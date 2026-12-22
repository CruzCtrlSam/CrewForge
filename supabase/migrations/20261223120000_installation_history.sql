-- Private, append-only Installation records. Only the authenticated RPC can access them.
create schema if not exists installation_private;
revoke all on schema installation_private from public, anon, authenticated;
create table installation_private.reports(
  id bigint generated always as identity primary key,
  company text not null, job text not null, day date not null, shift text not null,
  kind text not null, author uuid not null, revision int not null,
  submitted_at timestamptz not null default clock_timestamp(), snapshot jsonb not null,
  unique(company,job,day,shift,kind,author,revision)
);
create table installation_private.decisions(
  report bigint primary key references installation_private.reports(id),
  reviewer uuid not null, reviewed_at timestamptz not null default clock_timestamp(),
  decision text not null check(decision in ('Approved','Returned')), notes text not null,
  requirements text not null, reviewer_name text not null
);
alter table installation_private.reports enable row level security;
alter table installation_private.decisions enable row level security;
revoke all on all tables in schema installation_private from public,anon,authenticated,service_role;

create function installation_private.lock_record() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'Append-only record'; end $$;
create trigger keep_report before update or delete or truncate on installation_private.reports
 for each statement execute function installation_private.lock_record();
create trigger keep_decision before update or delete or truncate on installation_private.decisions
 for each statement execute function installation_private.lock_record();

-- Frozen v1 form definitions. Each tuple carries the field ID, English label,
-- permitted values, required flag, narrative flag and parent hazard ID.
create function installation_private.validate_v1(daily boolean, payload jsonb, rev int)
returns jsonb language plpgsql set search_path='' as $$
declare
  spec jsonb := case when daily then $jha$[
["foreman", "Foreman", null, true, false, null],
["gps", "GPS Coordinates", null, true, false, null],
["address", "Address", null, true, false, null],
["description", "Description", null, true, true, null],
["descriptionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["Q1", "1. Required PPE Worn", ["Yes", "No"], true, false, null],
["Q2", "2. Falling Objects", ["Yes", "No"], true, false, null],
["Q3", "3. Excessive Noise", ["Yes", "No"], true, false, null],
["Q4", "4. Skytrak Use", ["Yes", "No"], true, false, null],
["Q5", "5. Hand & Power Tools", ["Yes", "No"], true, false, null],
["Q6", "6. Welding", ["Yes", "No"], true, false, null],
["Q7", "7. Hot Work", ["Yes", "No"], true, false, null],
["Q8", "8. Personnel Badged", ["Yes", "No"], true, false, null],
["Q9", "9. First Aid Kit Available", ["Yes", "No"], true, false, null],
["Q10", "10. Fuel Container in Good Condition", ["Yes", "No"], true, false, null],
["Q11", "11. Spill Kit Accessible", ["Yes", "No"], true, false, null],
["Q12", "12. Fall Hazard", ["Yes", "No"], true, false, null],
["Q13", "13. Slippery Surfaces", ["Yes", "No"], true, false, null],
["Q14", "14. Hand Injury", ["Yes", "No"], true, false, null],
["Q15", "15. Heat & Cold Stress", ["Yes", "No"], true, false, null],
["Q16", "16. Ladders", ["Yes", "No"], true, false, null],
["Q17", "17. Silica Exposure", ["Yes", "No"], true, false, null],
["Q18", "18. Unload Trucks", ["Yes", "No"], true, false, null],
["Q19", "19. Welding Units in Good Condition", ["Yes", "No"], true, false, null],
["Q20", "20. Traffic Cones Available", ["Yes", "No"], true, false, null],
["Q21", "21. Rigging Equipment Inspected", ["Yes", "No"], true, false, null],
["Q22", "22. Fire Extinguisher Available", ["Yes", "No"], true, false, null],
["arrival.traffic", "Vehicle traffic", ["Present", "Absent"], false, false, null],
["arrival.traffic.routes", "Separate walking and delivery routes", ["In place", "Not in place", "Not applicable"], true, false, "arrival.traffic"],
["arrival.traffic.spotter", "Assign a trained spotter at blind spots", ["In place", "Not in place", "Not applicable"], true, false, "arrival.traffic"],
["arrival.traffic.plan", "Site-specific controls, gaps and justification", null, true, true, "arrival.traffic"],
["arrival.traffic.planEN", "Reviewed English version (if Spanish)", null, false, false, "arrival.traffic"],
["arrival.slip", "Slips and falls", ["Present", "Absent"], false, false, null],
["arrival.slip.clear", "Clear walking surfaces", ["In place", "Not in place", "Not applicable"], true, false, "arrival.slip"],
["arrival.slip.edge", "Verify edge protection and ladder access", ["In place", "Not in place", "Not applicable"], true, false, "arrival.slip"],
["arrival.slip.plan", "Site-specific controls, gaps and justification", null, true, true, "arrival.slip"],
["arrival.slip.planEN", "Reviewed English version (if Spanish)", null, false, false, "arrival.slip"],
["stage.band", "Stored energy and rolling bundles", ["Present", "Absent"], false, false, null],
["stage.band.block", "Chock and stabilize before release", ["In place", "Not in place", "Not applicable"], true, false, "stage.band"],
["stage.band.release", "Use approved band cutter outside recoil path", ["In place", "Not in place", "Not applicable"], true, false, "stage.band"],
["stage.band.plan", "Site-specific controls, gaps and justification", null, true, true, "stage.band"],
["stage.band.planEN", "Reviewed English version (if Spanish)", null, false, false, "stage.band"],
["stage.wildlife", "Snakes in bundles and insects", ["Present", "Absent"], false, false, null],
["stage.wildlife.inspect", "Inspect visually before reaching in", ["In place", "Not in place", "Not applicable"], true, false, "stage.wildlife"],
["stage.wildlife.isolate", "Isolate animals and call trained responders", ["In place", "Not in place", "Not applicable"], true, false, "stage.wildlife"],
["stage.wildlife.plan", "Site-specific controls, gaps and justification", null, true, true, "stage.wildlife"],
["stage.wildlife.planEN", "Reviewed English version (if Spanish)", null, false, false, "stage.wildlife"],
["steel.long", "Long bar swing and strain", ["Present", "Absent"], false, false, null],
["steel.long.route", "Clear the full travel and turning path", ["In place", "Not in place", "Not applicable"], true, false, "steel.long"],
["steel.long.team", "Plan coordinated team or mechanical handling", ["In place", "Not in place", "Not applicable"], true, false, "steel.long"],
["steel.long.plan", "Site-specific controls, gaps and justification", null, true, true, "steel.long"],
["steel.long.planEN", "Reviewed English version (if Spanish)", null, false, false, "steel.long"],
["steel.pinch", "Pinch, crush and cuts", ["Present", "Absent"], false, false, null],
["steel.pinch.hands", "Keep hands out of pinch zones using tools", ["In place", "Not in place", "Not applicable"], true, false, "steel.pinch"],
["steel.pinch.ppe", "Verify task-specific hand and eye protection", ["In place", "Not in place", "Not applicable"], true, false, "steel.pinch"],
["steel.pinch.plan", "Site-specific controls, gaps and justification", null, true, true, "steel.pinch"],
["steel.pinch.planEN", "Reviewed English version (if Spanish)", null, false, false, "steel.pinch"],
["steel.tie", "Repetitive bending and tying", ["Present", "Absent"], false, false, null],
["steel.tie.rotate", "Rotate tasks and plan recovery breaks", ["In place", "Not in place", "Not applicable"], true, false, "steel.tie"],
["steel.tie.tools", "Select suitable reach tools", ["In place", "Not in place", "Not applicable"], true, false, "steel.tie"],
["steel.tie.plan", "Site-specific controls, gaps and justification", null, true, true, "steel.tie"],
["steel.tie.planEN", "Reviewed English version (if Spanish)", null, false, false, "steel.tie"],
["steel.impale", "Exposed ends", ["Present", "Absent"], false, false, null],
["steel.impale.guard", "Verify impalement-rated protection", ["In place", "Not in place", "Not applicable"], true, false, "steel.impale"],
["steel.impale.barrier", "Restrict access to exposed steel", ["In place", "Not in place", "Not applicable"], true, false, "steel.impale"],
["steel.impale.plan", "Site-specific controls, gaps and justification", null, true, true, "steel.impale"],
["steel.impale.planEN", "Reviewed English version (if Spanish)", null, false, false, "steel.impale"],
["steel.cage", "Cage collapse during placement", ["Present", "Absent"], false, false, null],
["steel.cage.brace", "Verify engineered bracing plan", ["In place", "Not in place", "Not applicable"], true, false, "steel.cage"],
["steel.cage.release", "Confirm stability before releasing rigging", ["In place", "Not in place", "Not applicable"], true, false, "steel.cage"],
["steel.cage.plan", "Site-specific controls, gaps and justification", null, true, true, "steel.cage"],
["steel.cage.planEN", "Reviewed English version (if Spanish)", null, false, false, "steel.cage"],
["lift.capacity", "Load weight and crane support", ["Present", "Absent"], false, false, null],
["lift.capacity.weight", "Verify weight, radius and capacity against lift plan", ["In place", "Not in place", "Not applicable"], true, false, "lift.capacity"],
["lift.capacity.ground", "Verify ground support and outrigger plan", ["In place", "Not in place", "Not applicable"], true, false, "lift.capacity"],
["lift.capacity.gear", "Competent person checks rated rigging", ["In place", "Not in place", "Not applicable"], true, false, "lift.capacity"],
["lift.capacity.plan", "Site-specific controls, gaps and justification", null, true, true, "lift.capacity"],
["lift.capacity.planEN", "Reviewed English version (if Spanish)", null, false, false, "lift.capacity"],
["lift.swing", "Suspended loads and swing radius", ["Present", "Absent"], false, false, null],
["lift.swing.zone", "Barricade swing and drop zones, keep people clear", ["In place", "Not in place", "Not applicable"], true, false, "lift.swing"],
["lift.swing.radio", "Confirm signal person, communication and stop signal", ["In place", "Not in place", "Not applicable"], true, false, "lift.swing"],
["lift.swing.plan", "Site-specific controls, gaps and justification", null, true, true, "lift.swing"],
["lift.swing.planEN", "Reviewed English version (if Spanish)", null, false, false, "lift.swing"],
["pier.collapse", "Unstable soil and access", ["Present", "Absent"], false, false, null],
["pier.collapse.system", "Competent person verifies protective system", ["In place", "Not in place", "Not applicable"], true, false, "pier.collapse"],
["pier.collapse.exit", "Confirm safe access and egress", ["In place", "Not in place", "Not applicable"], true, false, "pier.collapse"],
["pier.collapse.plan", "Site-specific controls, gaps and justification", null, true, true, "pier.collapse"],
["pier.collapse.planEN", "Reviewed English version (if Spanish)", null, false, false, "pier.collapse"],
["pier.entry", "Water and hazardous atmosphere", ["Present", "Absent"], false, false, null],
["pier.entry.water", "Verify water control before entry", ["In place", "Not in place", "Not applicable"], true, false, "pier.entry"],
["pier.entry.air", "Review entry permit, monitoring and rescue requirements", ["In place", "Not in place", "Not applicable"], true, false, "pier.entry"],
["pier.entry.plan", "Site-specific controls, gaps and justification", null, true, true, "pier.entry"],
["pier.entry.planEN", "Reviewed English version (if Spanish)", null, false, false, "pier.entry"],
["pier.utility", "Buried utilities", ["Present", "Absent"], false, false, null],
["pier.utility.locate", "Verify utility locations with owner", ["In place", "Not in place", "Not applicable"], true, false, "pier.utility"],
["pier.utility.protect", "Review excavation limits and isolation", ["In place", "Not in place", "Not applicable"], true, false, "pier.utility"],
["pier.utility.plan", "Site-specific controls, gaps and justification", null, true, true, "pier.utility"],
["pier.utility.planEN", "Reviewed English version (if Spanish)", null, false, false, "pier.utility"],
["power.conduct", "Conductive rebar near energized lines", ["Present", "Absent"], false, false, null],
["power.conduct.owner", "Confirm isolation or approved clearances with utility and qualified person", ["In place", "Not in place", "Not applicable"], true, false, "power.conduct"],
["power.conduct.limit", "Mark boundaries accounting for full bar and boom reach", ["In place", "Not in place", "Not applicable"], true, false, "power.conduct"],
["power.conduct.plan", "Site-specific controls, gaps and justification", null, true, true, "power.conduct"],
["power.conduct.planEN", "Reviewed English version (if Spanish)", null, false, false, "power.conduct"],
["weather.thermal", "Heat and cold", ["Present", "Absent"], false, false, null],
["weather.thermal.rest", "Plan hydration, shelter and recovery breaks", ["In place", "Not in place", "Not applicable"], true, false, "weather.thermal"],
["weather.thermal.buddy", "Assign buddies to check symptoms", ["In place", "Not in place", "Not applicable"], true, false, "weather.thermal"],
["weather.thermal.plan", "Site-specific controls, gaps and justification", null, true, true, "weather.thermal"],
["weather.thermal.planEN", "Reviewed English version (if Spanish)", null, false, false, "weather.thermal"],
["weather.storm", "Lightning and wind", ["Present", "Absent"], false, false, null],
["weather.storm.monitor", "Monitor weather and site stop criteria", ["In place", "Not in place", "Not applicable"], true, false, "weather.storm"],
["weather.storm.shelter", "Identify shelter and secure loose materials", ["In place", "Not in place", "Not applicable"], true, false, "weather.storm"],
["weather.storm.plan", "Site-specific controls, gaps and justification", null, true, true, "weather.storm"],
["weather.storm.planEN", "Reviewed English version (if Spanish)", null, false, false, "weather.storm"],
["site.trades", "Adjacent trades and overhead hazards", ["Present", "Absent"], false, false, null],
["site.trades.sequence", "Coordinate schedules and overhead work", ["In place", "Not in place", "Not applicable"], true, false, "site.trades"],
["site.trades.exclude", "Establish exclusion zones below", ["In place", "Not in place", "Not applicable"], true, false, "site.trades"],
["site.trades.plan", "Site-specific controls, gaps and justification", null, true, true, "site.trades"],
["site.trades.planEN", "Reviewed English version (if Spanish)", null, false, false, "site.trades"],
["site.dust", "Silica and noise", ["Present", "Absent"], false, false, null],
["site.dust.silica", "Verify dust controls and respiratory plan", ["In place", "Not in place", "Not applicable"], true, false, "site.dust"],
["site.dust.noise", "Review exposure and hearing protection", ["In place", "Not in place", "Not applicable"], true, false, "site.dust"],
["site.dust.plan", "Site-specific controls, gaps and justification", null, true, true, "site.dust"],
["site.dust.planEN", "Reviewed English version (if Spanish)", null, false, false, "site.dust"],
["site.equipment", "Equipment and powered tools", ["Present", "Absent"], false, false, null],
["site.equipment.pre", "Inspect guards and remove defective units", ["In place", "Not in place", "Not applicable"], true, false, "site.equipment"],
["site.equipment.operator", "Verify operator authorization", ["In place", "Not in place", "Not applicable"], true, false, "site.equipment"],
["site.equipment.plan", "Site-specific controls, gaps and justification", null, true, true, "site.equipment"],
["site.equipment.planEN", "Reviewed English version (if Spanish)", null, false, false, "site.equipment"],
["remote.delay", "Delayed emergency response", ["Present", "Absent"], false, false, null],
["remote.delay.gps", "Verify coordinates and ambulance meeting point", ["In place", "Not in place", "Not applicable"], true, false, "remote.delay"],
["remote.delay.call", "Test communications and backup plan", ["In place", "Not in place", "Not applicable"], true, false, "remote.delay"],
["remote.delay.plan", "Site-specific controls, gaps and justification", null, true, true, "remote.delay"],
["remote.delay.planEN", "Reviewed English version (if Spanish)", null, false, false, "remote.delay"],
["weld.fire", "Fire and sparks", ["Present", "Absent"], false, false, null],
["weld.fire.permit", "Verify site authorization and qualified approved welder", ["In place", "Not in place", "Not applicable"], true, false, "weld.fire"],
["weld.fire.watch", "Remove combustibles and verify fire watch and extinguishers", ["In place", "Not in place", "Not applicable"], true, false, "weld.fire"],
["weld.fire.plan", "Site-specific controls, gaps and justification", null, true, true, "weld.fire"],
["weld.fire.planEN", "Reviewed English version (if Spanish)", null, false, false, "weld.fire"],
["weld.fume", "Fumes and galvanized coatings", ["Present", "Absent"], false, false, null],
["weld.fume.coat", "Identify coatings and review SDS", ["In place", "Not in place", "Not applicable"], true, false, "weld.fume"],
["weld.fume.vent", "Verify ventilation and respiratory controls", ["In place", "Not in place", "Not applicable"], true, false, "weld.fume"],
["weld.fume.plan", "Site-specific controls, gaps and justification", null, true, true, "weld.fume"],
["weld.fume.planEN", "Reviewed English version (if Spanish)", null, false, false, "weld.fume"],
["weld.arc", "Arc and electrical exposure", ["Present", "Absent"], false, false, null],
["weld.arc.screen", "Verify shields and welding PPE", ["In place", "Not in place", "Not applicable"], true, false, "weld.arc"],
["weld.arc.leads", "Inspect leads, grounding and connections", ["In place", "Not in place", "Not applicable"], true, false, "weld.arc"],
["weld.arc.plan", "Site-specific controls, gaps and justification", null, true, true, "weld.arc"],
["weld.arc.planEN", "Reviewed English version (if Spanish)", null, false, false, "weld.arc"],
["weld.gas", "Gas cylinders", ["Present", "Absent"], false, false, null],
["weld.gas.secure", "Secure and separate cylinders per site plan", ["In place", "Not in place", "Not applicable"], true, false, "weld.gas"],
["weld.gas.leak", "Check hoses and fittings for leaks", ["In place", "Not in place", "Not applicable"], true, false, "weld.gas"],
["weld.gas.plan", "Site-specific controls, gaps and justification", null, true, true, "weld.gas"],
["weld.gas.planEN", "Reviewed English version (if Spanish)", null, false, false, "weld.gas"],
["other", "Other task or hazard", null, false, true, null],
["otherEN", "Reviewed English version (if Spanish)", null, false, false, null],
["otherPlan", "Other corrective action", null, false, true, null],
["otherPlanEN", "Reviewed English version (if Spanish)", null, false, false, null],
["otherStatus", "Other control status", ["In place", "Not in place"], false, false, null],
["hospital", "Nearest Hospital · Name", null, true, false, null],
["hospitalAddress", "Hospital address", null, true, false, null],
["venom", "Venom Hospital · Name", null, true, false, null],
["venomAddress", "Venom hospital address", null, true, false, null],
["cpr", "CPR trained on site", ["Yes", "No"], true, false, null],
["fire", "Fire Index Rating", ["Blue", "Green", "Yellow", "Orange", "Red"], true, false, null],
["flag", "Red Flag Warning", ["Yes", "No"], true, false, null],
["lead", "Crew Leader", null, true, false, null],
["leadPhone", "Phone", null, true, false, null],
["supervisor", "Supervisor", null, true, false, null],
["supervisorPhone", "Phone", null, true, false, null],
["routeEN", "Evacuation route (EN)", null, true, false, null],
["routeES", "Evacuation route (ES)", null, true, false, null],
["inventory", "Fire suppression tool inventory", null, true, true, null],
["inventoryEN", "Reviewed English version (if Spanish)", null, false, false, null],
["notes", "Safety notes", null, false, true, null],
["notesEN", "Reviewed English version (if Spanish)", null, false, false, null],
["crew1", "1. Name", null, true, false, null],
["crew1Date", "Date", null, true, false, null],
["signer0", "Crew Leader", null, false, false, null],
["date0", "Date", null, false, false, null],
["signer1", "Supervisor", null, false, false, null],
["date1", "Date", null, false, false, null],
["signer2", "Safety", null, false, false, null],
["date2", "Date", null, false, false, null],
["reviewer", "English translation reviewed by", null, false, false, null]
]$jha$::jsonb else $audit$[
["inspector", "Inspector Name", null, true, false, null],
["firm", "Inspector Company", null, true, false, null],
["time", "Time of Inspection", null, true, false, null],
["location", "Location of Inspection", null, true, false, null],
["others", "Any Other Attendees?", null, false, false, null],
["S.170", "Workers adequately protected for cold conditions? Work area protected with wind breaks where possible. Work plan adjusted to reduce duration of exposure, and specify use of buddy system in temps of 10 degrees F or less?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.170.finding", "Finding", null, false, true, null],
["S.170.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.170.action", "Action taken", null, false, true, null],
["S.170.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.442", "Safe and adequate access is provided to all work areas including elevated platforms and subgrade work locations?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.442.finding", "Finding", null, false, true, null],
["S.442.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.442.action", "Action taken", null, false, true, null],
["S.442.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.443", "Project access points are designated with overhead protection provided as necessary?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.443.finding", "Finding", null, false, true, null],
["S.443.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.443.action", "Action taken", null, false, true, null],
["S.443.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.444", "Walking paths (interior and exterior) are clear, and free of slip/trip hazards?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.444.finding", "Finding", null, false, true, null],
["S.444.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.444.action", "Action taken", null, false, true, null],
["S.444.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.446", "Lift plan has been reviewed with crew and is available in the work area. Lifting operations are proceeding according to the plan? Any approved deviations have been redlined in the plan and signed off by responsible parties?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.446.finding", "Finding", null, false, true, null],
["S.446.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.446.action", "Action taken", null, false, true, null],
["S.446.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.447", "Taglines are used on all loads?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.447.finding", "Finding", null, false, true, null],
["S.447.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.447.action", "Action taken", null, false, true, null],
["S.447.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.450", "Swing radius is properly marked and barricaded?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.450.finding", "Finding", null, false, true, null],
["S.450.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.450.action", "Action taken", null, false, true, null],
["S.450.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.453", "Temporary Systems are protected from damage? (cords elevated off walking/working surface, distribution units positioned out of path of equipment traffic, etc.)", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.453.finding", "Finding", null, false, true, null],
["S.453.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.453.action", "Action taken", null, false, true, null],
["S.453.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.455", "All equipment has been inspected prior to use?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.455.finding", "Finding", null, false, true, null],
["S.455.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.455.action", "Action taken", null, false, true, null],
["S.455.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.456", "Equipment is used in accordance with manufacturer's recommendations including seat belts being worn?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.456.finding", "Finding", null, false, true, null],
["S.456.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.456.action", "Action taken", null, false, true, null],
["S.456.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.457", "Phones, tablets or earbuds are NOT being used while operating equipment, UTVs or vehicles?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.457.finding", "Finding", null, false, true, null],
["S.457.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.457.action", "Action taken", null, false, true, null],
["S.457.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.460", "All workers at heights are protected from falling and fall protection plan has been reviewed by crews?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.460.finding", "Finding", null, false, true, null],
["S.460.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.460.action", "Action taken", null, false, true, null],
["S.460.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.461", "All holes are properly covered, marked and secured?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.461.finding", "Finding", null, false, true, null],
["S.461.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.461.action", "Action taken", null, false, true, null],
["S.461.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.462", "Alternate protection provided for temporarily removed guardrails and hole covers? Temporarily removed guardrails and hole covers are promptly replaced before leaving area unattended?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.462.finding", "Finding", null, false, true, null],
["S.462.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.462.action", "Action taken", null, false, true, null],
["S.462.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.463", "Primary and Secondary controls are in place. Prevention measures utilized for work at heights (tool tethers, debris netting, edge barriers, hole covers etc.) Protective measures implemented to mitigate potential falling object hazards for workers at lower levels (catch nets/decks, canopies at entrance/egress points, delineation of restricted access/exclusion zones, etc.)?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.463.finding", "Finding", null, false, true, null],
["S.463.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.463.action", "Action taken", null, false, true, null],
["S.463.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.465", "All provisions of the Hot Work permit are being met, as authorized by the General Contractor? Fire watch, if required, has no other duties?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.465.finding", "Finding", null, false, true, null],
["S.465.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.465.action", "Action taken", null, false, true, null],
["S.465.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.466", "Portable fire extinguishers are adequately distributed (travel distance no more than 100 ft.), are current on annual and monthly inspections, and paths to fire extinguishers are clear of obstruction or tripping hazards?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.466.finding", "Finding", null, false, true, null],
["S.466.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.466.action", "Action taken", null, false, true, null],
["S.466.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.467", "Compressed fuel gas cylinders are properly stored; secured and separate from oxygen cylinders in well ventilated locations?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.467.finding", "Finding", null, false, true, null],
["S.467.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.467.action", "Action taken", null, false, true, null],
["S.467.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.469", "Only approved hand and power tools are on site, used properly and for their intended purpose?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.469.finding", "Finding", null, false, true, null],
["S.469.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.469.action", "Action taken", null, false, true, null],
["S.469.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.470", "Tools are in safe working condition; guards, handles, dust collection and other safety features are in place and functioning properly?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.470.finding", "Finding", null, false, true, null],
["S.470.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.470.action", "Action taken", null, false, true, null],
["S.470.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.471", "Proper PPE is in use for the tool being used? (Hearing protection, face shields, etc.)", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.471.finding", "Finding", null, false, true, null],
["S.471.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.471.action", "Action taken", null, false, true, null],
["S.471.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.472", "All workers have access to, and know the location of the chemical Safety Data Sheets (SDS)?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.472.finding", "Finding", null, false, true, null],
["S.472.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.472.action", "Action taken", null, false, true, null],
["S.472.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.473", "Chemical containers are properly stored and labeled for contents? Secondary Containment is present and free of leaks?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.473.finding", "Finding", null, false, true, null],
["S.473.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.473.action", "Action taken", null, false, true, null],
["S.473.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.474", "Water is within reasonable distance of work activities? Adequate shade/shelter for breaks; adequate frequency of breaks?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.474.finding", "Finding", null, false, true, null],
["S.474.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.474.action", "Action taken", null, false, true, null],
["S.474.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.475", "Adequate debris receptacles are available in work area? Active work areas are cleaned as work progresses? Scrap and debris are promptly placed into a receptacle or gondola so no trash hits the floor? Containers emptied frequently to avoid overfilling; no debris piles on floor?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.475.finding", "Finding", null, false, true, null],
["S.475.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.475.action", "Action taken", null, false, true, null],
["S.475.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.476", "All work areas are adequately illuminated?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.476.finding", "Finding", null, false, true, null],
["S.476.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.476.action", "Action taken", null, false, true, null],
["S.476.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.477", "Material handling equipment & rigging has been inspected by a competent person prior to use?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.477.finding", "Finding", null, false, true, null],
["S.477.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.477.action", "Action taken", null, false, true, null],
["S.477.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.478", "Material weighing at or above 50lbs is being manually handled by more than one Team Member or by other mechanical means?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.478.finding", "Finding", null, false, true, null],
["S.478.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.478.action", "Action taken", null, false, true, null],
["S.478.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.479", "Pretask plan cards are in the work area, complete, and signed by crew?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.479.finding", "Finding", null, false, true, null],
["S.479.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.479.action", "Action taken", null, false, true, null],
["S.479.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.480", "Work being performed adheres to the plan?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.480.finding", "Finding", null, false, true, null],
["S.480.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.480.action", "Action taken", null, false, true, null],
["S.480.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.481", "Rebar, pipe, conduit, fence posts, and similar materials maintained in a fashion that does not create an impalement hazard? (Capped, guarded, etc.)", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.481.finding", "Finding", null, false, true, null],
["S.481.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.481.action", "Action taken", null, false, true, null],
["S.481.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.482", "Swing gates or chains are installed at all access points (workers are not required to climb over or through guardrails)?", ["Meets Expectations", "Needs Improvement", "N/A"], true, false, null],
["S.482.finding", "Finding", null, false, true, null],
["S.482.findingEN", "Reviewed English version (if Spanish)", null, false, false, null],
["S.482.action", "Action taken", null, false, true, null],
["S.482.actionEN", "Reviewed English version (if Spanish)", null, false, false, null],
["reviewer", "English translation reviewed by", null, false, false, null]
]$audit$::jsonb end;
  raw jsonb := payload->'raw'; langs jsonb:=payload->'languages';
  item jsonb; k text; v text; txt text; required boolean; finding text; action_taken text;
  lines jsonb:='[]'; ink jsonb:='[]'; marks jsonb:='{}'; selections jsonb:='{}';
  n int:=0; findings int:=0; i int; allowed_keys text[]:='{}'; labels jsonb:='{}';
  need_review boolean:=false; hazard boolean:=false; gaps boolean:=false;
begin
  if jsonb_typeof(raw) is distinct from 'object' or jsonb_typeof(langs) is distinct from 'object'
    or jsonb_typeof(payload->'ink') is distinct from 'array' then raise exception 'Missing form'; end if;
  if rev>1 then spec:='[["reason","Reason for revision",null,true,true,null],["reasonEN","English",null,false,false,null]]'::jsonb || spec; end if;
  if daily then
    n:=(payload->>'count')::int;
    if n is null or n not between 1 and 24 then raise exception 'Attendance'; end if;
    for i in 2..n loop
      spec:=spec || jsonb_build_array(jsonb_build_array('crew'||i,i||'. Name',null,true,false,null),
             jsonb_build_array('crew'||i||'Date','Date',null,true,false,null));
    end loop;
    for i in 1..n loop
      labels:=labels||jsonb_build_object('crew'||i||'In','Sign In','crew'||i||'Out','Sign Out');
    end loop;
    labels:=labels||'{"sign0":"Crew Leader","sign1":"Supervisor","sign2":"Safety"}'::jsonb;
  else labels:='{"inspectorSign":"Inspector Signature"}'; end if;
  for item in select value from jsonb_array_elements(payload->'ink') loop
    k:=item->>0; v:=item->>2;
    if k is null or not (labels ? k) or marks ? k or v is null or length(v) not between 100 and 250000
      or v !~ '^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$' then raise exception 'Invalid signature'; end if;
    marks:=marks||jsonb_build_object(k,true);
    ink:=ink||jsonb_build_array(jsonb_build_array(k,labels->>k,v));
  end loop;
  if daily then
    if not (marks ? 'sign0') then raise exception 'Crew leader signature required'; end if;
    for i in 0..2 loop
      if (marks ? ('sign'||i)) is distinct from (coalesce(trim(raw->>('signer'||i)),'')<>'')
       or (marks ? ('sign'||i)) is distinct from (coalesce(trim(raw->>('date'||i)),'')<>'')
       then raise exception 'Incomplete signature'; end if;
    end loop;
  elsif not marks ? 'inspectorSign' then raise exception 'Missing signature'; end if;
  for item in select value from jsonb_array_elements(spec) loop
    k:=item->>0; allowed_keys:=array_append(allowed_keys,k);
    v:=trim(coalesce(raw->>k,''));
    if (raw ? k and jsonb_typeof(raw->k)<>'string') or length(v)>1200 then raise exception 'Invalid value'; end if;
    if item->>5 is not null and (raw->>(item->>5)) is distinct from 'Present' then
      if v<>'' then raise exception 'Inactive hazard'; end if;
      continue;
    end if;
    required:=(item->>3)::boolean;
    if k in ('other','otherStatus','otherPlan') and coalesce(raw->>'other','')||coalesce(raw->>'otherStatus','')||coalesce(raw->>'otherPlan','')<>'' then required:=true; end if;
    if required and v='' then raise exception 'Missing %',k; end if;
    if v='' then continue; end if;
    if k ~ '^(crew[0-9]+Date|date[012])$' then perform v::date; end if;
    if k='time' then perform v::time; end if;
    if jsonb_typeof(item->2)='array' then
      if not ((item->2) ? v) then raise exception 'Unknown choice'; end if;
      selections:=selections||jsonb_build_object(k,v);
      if v='Present' then hazard:=true; end if;
      if v='Not in place' then gaps:=true; end if;
    end if;
    if k ~ '^S[.][0-9]+$' then
      finding:=trim(coalesce(raw->>(k||'.finding'),''));
      action_taken:=trim(coalesce(raw->>(k||'.action'),''));
      if (v='Needs Improvement' or finding<>'' or action_taken<>'') then
        if finding='' or action_taken='' then raise exception 'Finding and action required'; end if;
        findings:=findings+1;
      end if;
    end if;
    if k='routeES' or (right(k,2)='EN' and k<>'routeEN') then continue; end if;
    txt:=v;
    if (item->>4)::boolean then
      if coalesce(langs->>k,'') not in ('en','es') then raise exception 'Language required'; end if;
      if langs->>k='es' then
        need_review:=true; txt:=trim(coalesce(raw->>(k||'EN'),''));
        if txt='' then raise exception 'Translation required'; end if;
      end if;
    end if;
    lines:=lines||jsonb_build_array(jsonb_build_array(k,item->>1,txt));
  end loop;
  if exists(select from jsonb_object_keys(raw) f where not (f=any(allowed_keys))) then raise exception 'Unknown field'; end if;
  if need_review and trim(coalesce(raw->>'reviewer',''))='' then raise exception 'Translation reviewer required'; end if;
  if daily and not hazard and trim(coalesce(raw->>'other',''))='' then raise exception 'Assess hazards'; end if;
  return jsonb_build_object('raw',raw,'languages',langs,'count',n,'lines',lines,'selections',selections,
   'ink',ink,'gaps',gaps,'signatures',marks,'catalog',1,
   'totals',case when daily then '' else 'Number of Findings: '||findings||' · Number of Actions: '||findings end);
end $$;

create function public.installation_history_v1(request jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  workspace jsonb; foreman text;
  caller uuid:=auth.uid(); meta jsonb; tenant text; actor text; is_safety boolean;
  s jsonb:=request->'scope'; j text:=s->>'job'; d date:=(s->>'day')::date;
  sh text:=s->>'shift'; typ text:=s->>'kind'; owner_id uuid:=(s->>'uid')::uuid;
  op text:=request->>'op'; job_name text; last_report installation_private.reports%rowtype;
  version_no int; doc jsonb; result jsonb; review text:=request->>'decision';
  requirements text:=trim(request->>'requirements'); remarks text:=trim(request->>'notes');
begin
  if caller is null or octet_length(request::text)>4500000 then raise exception 'Invalid request'; end if;
  select raw_app_meta_data into meta from auth.users where id=caller and deleted_at is null
    and (banned_until is null or banned_until<=now());
  tenant:=meta->>'company_code';
  is_safety:=meta->>'role'='Safety';
  select m.display_name into actor from public.company_members m
    where m.user_id=caller and m.company_code=tenant and m.active and m.role=meta->>'role';
  if not found or tenant is distinct from s->>'company' or s->>'area' is distinct from 'rebarInstall'
    or meta->>'role' not in ('Foreman','Safety') then raise exception 'Access denied'; end if;
  if not is_safety and (meta->>'area' is distinct from 'rebarInstall' or
      jsonb_typeof(meta->'job_ids') is distinct from 'array' or not ((meta->'job_ids') ? j)
      or owner_id is distinct from caller) then raise exception 'Job not assigned'; end if;
  select item->>'name',a.data into job_name,workspace from public.companies c join public.app_state a on c.workspace_id=a.id
    cross join lateral jsonb_array_elements(a.data->'jobs') item
    where c.active and c.code=tenant and item->>'area'='rebarInstall' and item->>'id'=j
      and coalesce(item->>'status','Active')='Active';
  if not found or d is null or not isfinite(d) or coalesce(sh,'') not in ('Day','Night')
    or coalesce(typ,'') not in ('Daily JHA','General Safety Inspection') then raise exception 'Invalid scope'; end if;
  -- Same active foreman and rename mapping as workspace-access.
  if not is_safety then
    foreman:=coalesce(nullif(meta->>'employee_name',''),meta->>'display_name');
    select coalesce((select link->>'current' from jsonb_array_elements(workspace->'profileLogins') link
      where link->>'area'='rebarInstall' and lower(trim(link->>'original'))=lower(trim(foreman))),foreman) into foreman;
    if coalesce(trim(foreman),'')='' or
      (select count(*) from jsonb_array_elements(workspace->'people') person
       where person->>'area'='rebarInstall' and person->>'role'='Foreman'
       and lower(trim(person->>'name'))=lower(trim(foreman)))<>1 then raise exception 'Invalid foreman'; end if;
    if op='submit' and typ='Daily JHA' and request#>>'{payload,raw,foreman}' is distinct from foreman then
      raise exception 'Foreman mismatch'; end if;
  end if;
  if op='queue' and is_safety then
    return (select coalesce(jsonb_agg(to_jsonb(q)),'[]') from (
      select distinct on(r.author) r.author as uid, r.snapshot->>'author' as name,r.revision,
        coalesce(b.decision,'Pending') as status
      from installation_private.reports r left join installation_private.decisions b on b.report=r.id
      where (r.company,r.job,r.day,r.shift,r.kind)=(tenant,j,d,sh,typ)
      order by r.author,r.revision desc) q);
  end if;
  if owner_id is null then raise exception 'Missing author'; end if;
  if op='history' then
    select coalesce(jsonb_agg(r.snapshot || jsonb_build_object('version',r.revision,'at',r.submitted_at,
       'scope',jsonb_build_object('company',tenant,'area','rebarInstall','uid',owner_id,'job',j,'day',d,'shift',sh,'kind',typ),
       'decision',b.decision,'notes',b.notes,'requirements',b.requirements,'reviewedBy',b.reviewer_name,'reviewedAt',b.reviewed_at)
       order by r.revision),'[]') into result
    from installation_private.reports r left join installation_private.decisions b on b.report=r.id
    where (r.company,r.job,r.day,r.shift,r.kind,r.author)=(tenant,j,d,sh,typ,owner_id);
    return result;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(jsonb_build_array(tenant,j,d,sh,typ,owner_id)::text,0));
  select * into last_report from installation_private.reports r
    where (r.company,r.job,r.day,r.shift,r.kind,r.author)=(tenant,j,d,sh,typ,owner_id)
    order by revision desc limit 1;
  version_no:=coalesce(last_report.revision,0);
  if (request->>'expected')::int is distinct from version_no then raise exception 'Refresh history'; end if;
  if op='submit' and not is_safety then
    doc:=installation_private.validate_v1(typ='Daily JHA',request->'payload',version_no+1);
    insert into installation_private.reports(company,job,day,shift,kind,author,revision,snapshot)
      values(tenant,j,d,sh,typ,caller,version_no+1,doc||jsonb_build_object('author',actor,'job',job_name));
  elsif op='review' and is_safety and owner_id<>caller and version_no>0 and review in ('Approved','Returned')
     and length(remarks) between 1 and 1200 and length(requirements) between 1 and 1200 and request->'confirmed'='true'::jsonb then
    if review='Approved' and typ='Daily JHA' and ((last_report.snapshot->>'gaps')::boolean
        or not ((last_report.snapshot->'signatures') ? 'sign0')) then
      raise exception 'Missing JHA controls or signatures';
    end if;
    insert into installation_private.decisions(report,reviewer,decision,notes,requirements,reviewer_name)
      values(last_report.id,caller,review,remarks,requirements,actor);
  else raise exception 'Action denied'; end if;
  return '{"ok":true}'::jsonb;
end $$;
revoke all on all functions in schema installation_private from public,anon,authenticated,service_role;
revoke all on function public.installation_history_v1(jsonb) from public,anon,service_role;
grant execute on function public.installation_history_v1(jsonb) to authenticated;
