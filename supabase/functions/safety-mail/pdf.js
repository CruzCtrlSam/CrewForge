import {PDFDocument,StandardFonts,rgb} from "npm:pdf-lib@1.17.1";
import {Buffer} from "node:buffer";

export async function formPDF(record, company) {
  const doc=await PDFDocument.create();
  const font=await doc.embedFont(StandardFonts.Helvetica);
  const bold=await doc.embedFont(StandardFonts.HelveticaBold);
  let page,y;
  function space(amount){
    if(page && y>amount+40) return;
    if(doc.getPageCount() >= 100) throw Error("Invalid request");
    page=doc.addPage([612,792]);
    page.drawText("CrewForge   /   Safety   ·   Seguridad   /   "+company+"    ·    "+doc.getPageCount(),
      {font:bold,size:14,x:42,y:742,color:rgb(.03,.28,.4)});
    y=708;
  }
  function line(text, heading=false){
    const safe=String(text).normalize("NFC").replace(/[^\x20-\x7e\xa0-\xff\n]/g," ");
    for(const part of safe.split("\n")){
      for(const chunk of part.match(/.{1,80}(?:\s|$)|.{1,80}/g)||[]){
        space(15);
        page.drawText(chunk,{font:heading?bold:font,x:heading?42:54,y,size:10,maxWidth:510,lineHeight:13});
        y-=chunk.length>60?28:16;
      }
    }
  }
  async function visit(value,key,depth){
    if(value==null || value==="")return;
    if(depth>10)throw Error("Invalid request");
    if(typeof value==="string" && value.startsWith("data:")){
      if(key==="image" && /^data:image\/png;base64,/.test(value) && value.length<500000){
        const image=await doc.embedPng(value);
        space(70); page.drawImage(image,{x:54,y:y-60,...image.scaleToFit(180,58)});y-=70;
      }
      return;
    }
    if(key)line(key.replace(/([a-z])([A-Z])/g,"$1 $2").replaceAll("_"," "),true);
    if(typeof value!=="object")return line(value);
    for(const [field,item] of Object.entries(value)){
      if(["files","dataUrl","attachments"].includes(field))continue;
      await visit(item,Array.isArray(value)?String(Number(field)+1):field,depth+1);
    }
  }
  space(40);
  await visit(record,"",0);
  return {filename:"CrewForge-Safety.pdf",content:Buffer.from(await doc.save()).toString("base64")};
}
