const boilerplate=/^[ \t]*\[[ \t]*(?:add (?:a |one )?(?:description|specific example|sentence|why this role|why you|your name)|your name|dein name|ergänze(?: in eigenen worten)?(?:,)?|beispiel ergänzen)\b[^\r\n]*[ \t]*\][ \t]*$/i;
const embedded=/\s*\[(?:Add why this role[^\]]*|Add a specific example[^\]]*|Add one sentence[^\]]*|Ergänze[^\]]*|Your name|Dein Name)\]/gi;
export function printableText(value){
 return String(value??'').replace(/\r\n?/g,'\n').replace(/[\u200B\uFEFF]/g,'').replace(/^[\t .]*\.\s{2,}(?=Add (?:description|discription)\b)/gim,'').replace(/^\s*Add (?:description|discription)\s*\.?\s*$/gim,'').replace(embedded,'').split('\n').filter(line=>!boilerplate.test(line)).map(line=>line.trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
export function printableLetter(title,company,letter,answers){
 const paragraphs=[printableText(letter),printableText(answers)].filter(Boolean);
 if(!paragraphs.length)return null;
 const heading=[printableText(title),printableText(company)].filter(Boolean).join(' · ');
 return {heading,paragraphs};
}
