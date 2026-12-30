"""Generate private SQL on stdout. Never put output or originals in the Pages checkout."""
import pathlib, base64, sys
folder=pathlib.Path(sys.argv[1])
for key,prefix in [('fire-en','Fire Extinguisher Inspection Checklist - English'),('fire-es','Fire Extinguisher Inspection Checklist - Spanish'),('hot','Hot Work Permit'),('sling','Registro de Inspeccion de Eslingas'),('trailer','Trailer Inspection Form')]:
    file=folder/(prefix+'.docx')
    print("insert into installation_private.field_templates(key,filename,content) values ('%s','%s',decode('%s','base64'));"%(key,file.name,base64.b64encode(file.read_bytes()).decode()))
