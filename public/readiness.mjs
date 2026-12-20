export const GUIDANCE={
 graduate:{label:'Make it in Germany: staying after studies',url:'https://www.make-it-in-germany.com/en/staying-in-germany-after-studies'},
 academic:{label:'BAMF: working in Germany with a degree',url:'https://www.bamf.de/EN/Themen/MigrationAufenthalt/ZuwandererDrittstaaten/Arbeit/Hochschulabsolvent/hochschulabsolvent-node.html'}
};
const rules={
 german:/\b(german|deutsch(?:e[nrms]?|kenntnisse)?|deutschsprachig)\b/i,
 english:/\b(english|englisch(?:e[nrms]?|kenntnisse)?)\b/i,
 education:/\b(enrol(?:led|ment)|enroll(?:ed|ment)|student status|ongoing studies|pursuing a degree|immatrikulat\w*|eingeschrieben|studierendenstatus|studium|studienabschluss|university degree|bachelor(?:['’]s|abschluss|studium)?|master(?:['’]s|abschluss|studium)?|graduated|graduate with a degree|absolvent\w*|studium zu beenden)\b/i,
 authorization:/\b(work authori[sz]ation|right to work|permit sponsorship|visa sponsorship|work permit|work and residence permit|residence and work permit|right to stay|no sponsorship|sponsor (?:a )?(?:visas?|work permits?)|arbeitserlaubnis|aufenthaltstitel|arbeitsgenehmigung|arbeitsberechtigung|visum|visa|sponsoring)\b/i,
 documents:/\b(application documents|documents required|cv|résumé|curriculum vitae|cover letter|letter of motivation|transcripts?|certificates?|portfolio|references|certified|lebenslauf|anschreiben|zeugnis\w*|notenspiegel|arbeitsprobe\w*|referenzen|bescheinigung\w*|motivationsschreiben|bewerbungsunterlagen|unterlagen)\b/i,
 experience:/\b((?:industry|work|working|professional|relevant|practical|hands-on|international|prior|professional working|first|full.time) experience|hands-on(?: [\w-]+){0,3} experience|led at least one project|led .*? through the complete lifecycle|years? of (?:relevant )?experience|experience (?:through|in|working|with)|(?:erste|relevante|praktische|internationale|einschlägige) (?:praktische )?erfahrung\w*|berufserfahrung|praxiserfahrung|programmiererfahrung|auslandserfahrung|berührungspunkte|erfahrung\w* (?:mit|in|durch))\b/i,
};
const bonus=/\b(nice to have|a plus|preferred|advantage|desirable|ideally|idealerweise|von vorteil|wünschenswert|erwünscht|kein muss|nice-to-have|optional|if available|falls vorhanden|sofern vorhanden)\b/i;
const negated=/\b(not required|not essential|no\s+german|nicht erforderlich|nicht vorausgesetzt|kein deutsch|ohne deutsch|no cover letter|kein anschreiben|benötigst du nicht|wird nicht benötigt)\b/i;
const qualifiedNegation=/\b(not necessarily|nicht zwangsläufig|nicht zwingend erforderlich|nicht unbedingt)\b/i;
const hard=/\b(required|must|mandatory|minimum|at least|prerequisite|eligibility|needed|mindestvoraussetzung|voraussetzung|erforderlich|mindestens|zwingend|musst|einschreibung erforderlich)\b/i;
const noSponsorship=/\b(no (visa )?sponsorship|cannot sponsor|unable to sponsor|kein (visumsponsoring|sponsoring))\b/i;
const levelPattern=/\b([ABC][12])\b/ig;
const either=/\b(and\/or|und\/oder|either|or|oder)\b/i;
const explicitBoth=/\b(both languages|both english and german|both german and english|beide[nr]? sprache[n]?)\b/i;
const languageContext=/\b(language|languages|kenntnisse|sprach\w*|fluency|fluent|spoken|written|verhandlungssicher\w*|proficiency)\b/i;
export const exampleDescription={de:'Unterstütze das Produktteam bei Auswertungen und der Verbesserung von Abläufen. Mindestvoraussetzung: Deutsch B2. Englisch ist von Vorteil. Ein abgeschlossenes Studium ist erforderlich. Bitte füge ein Anschreiben bei.',en:'Support the product team with reporting and process improvement. German at B2 is required. English is a plus. A university degree is required. Please attach a cover letter.'};
export function readinessLines(text){return String(text??'').split(/\n+|(?<=[.!?])\s+(?=[A-ZÄÖÜ])/).map(s=>s.trim().replace(/^\s*[-*•]\s+/, '')).filter(Boolean).slice(0,350);}
const uniqueLevels=s=>[...new Set([...s.matchAll(levelPattern)].map(m=>m[1].toUpperCase()))];
const requiredHeading=/^(?:candidate |job |role |minimum |must.have )?requirements(?: for application)?$|^voraussetzungen$|^mindestanforderungen$/i;
const profileHeading=/^(?:what you bring|what will qualify you|what we expect from you|who you are|skills and qualifications|qualifications|eligibility|dein profil|was bringst du mit|das bringst du mit|darüber hinaus bringst du folgendes mit|fähigkeiten, die du einbringst|your profile|deine skills|dein skillset|dein qualifikationsprofil|what makes you a great fit|this is how you['’]ll win us over|experience and skills|education|languages|is it you we are looking for)$/i;
const bonusHeading=/^(?:bonus|nice to have|preferred qualifications|advantageous|von vorteil|wünschenswert)$/i;
const nearGrad=/\b(?:in kürze (?:dein|das|ihr) studium zu beenden|kurz vor dem abschluss|soon.to.be(?:\/recent)? graduate|graduating soon|about to graduate|expected soon)\b/i;
const docsHeading=/^(?:documents|application documents|unterlagen|bewerbungsunterlagen)$/i;
const conditionalTerms=/\b(for non.e[uU] citizens|for non.e[uU] candidates|für nicht.eu.bürger\w*|if applicable|where applicable|falls zutreffend|gegebenenfalls)\b/i;
const explicitEnrollment=/\b(currently enrolled|enrollment as a regular student|are enrolled|remain a student|must be enrolled|immatrikuliert sein|derzeit immatrikuliert|eingeschrieben sein)\b/i;
const explicitMax=/\b(no more than|not have more than|less than|fewer than|at most|maximum of|up to|höchstens|nicht mehr als|maximal)\s+(?:\d+|one|two|three|four|five|ein|zwei|drei|vier|fünf)\s*(?:yrs?|years?|jahre[n]?)\b/i;
const requestedDoc=/\b(?:(?:please|bitte|don['’]t forget to)\s+(?:(?:also|einfach)\s+)?(?:apply|attach|include|submit|upload|füge|lade|reiche|hänge)|upload your (?:cv|résumé|transcript)|lade einfach deinen lebenslauf)\b/i;
const listedDegree=/\b(?:completed (?:a |your )?(?:degree|studies)|abgeschlossenes studium|du verfügst über einen (?:bachelor|master)abschluss|you (?:hold|have) (?:a |an )?(?:university|bachelor|master)|currently pursuing a degree)\b/i;
const missingStops=/\b((?:not be considered|will not be considered|considered only if)|nicht berücksichtigt werden können|werden nicht berücksichtigt)\b/i;
function classify(key,quote,context,hasNearGrad){
 const lang=key==='german'||key==='english';
 const cleanQuote=quote.replace(/\bnon[- ]German\b/gi,'').replace(/\bGerman equivalent\b/gi,'');
 if(key==='experience'&&/^(?:want|gain|you can gain|you will gain|learning from|you leave with|du sammelst|du lernst)\b/i.test(cleanQuote))return null;
 if(key==='education'&&nearGrad.test(cleanQuote)){const degreeRoute=/\b(?:master|bachelor|diploma|phd)\b/i.test(cleanQuote);return {quote,rank:degreeRoute?'listed':'timing',level:'',...(degreeRoute?{note:'timing'}:{})};}
 const permitDocument=key==='documents'&&context?.kind==='documents'&&rules.authorization.test(cleanQuote);
 if(!rules[key].test(cleanQuote)&&!permitDocument)return null;
 let scope=cleanQuote;
 const langs=Number(rules.german.test(scope))+Number(rules.english.test(scope));
 const counts=Object.values(rules).filter(re=>re.test(scope)).length;
 const crossCategory=counts>langs && lang;
 const sharedRule=/\bin (?:English and German|German and English) (?:is|are) required\b/i;
 const grammaticalPair=/\band\s+(?:German|English)\s+is needed\b|\band\s+(?:German|English)\s+(?:is|are) required\b/i;
 const both=lang&&langs===2&&(explicitBoth.test(scope)||sharedRule.test(scope));
 const sharedHard=lang&&langs===2&&!either.test(scope)&&grammaticalPair.test(scope);
 if(lang&&rules.documents.test(scope)&&!languageContext.test(scope)&&!uniqueLevels(scope).length)return null;
 if(lang&&langs===2&&either.test(scope))return {quote,rank:'alternative',level:''};
 if(lang&&langs===2&&!both){
  const segments=scope.split(/\s+\b(?:and|und|sowie)\b\s+|,\s+/i);
  const matches=segments.filter(s=>rules[key].test(s)&&Number(rules.german.test(s))+Number(rules.english.test(s))===1);
  if(matches.length!==1)return {quote,rank:'ambiguous',level:''};
  scope=matches[0];
 }
 if(key==='authorization'&&noSponsorship.test(scope))return {quote,rank:'restriction',level:''};
 if((key==='authorization'||key==='documents')&&conditionalTerms.test(scope))return {quote,rank:'conditional',level:'',...(context?{context:context.quote}:{})};
 if((key==='education'||key==='experience')&&rules.education.test(scope)&&rules.experience.test(scope)&&either.test(scope))return {quote,rank:'conditional',level:'',...(context?{context:context.quote}:{})};
 const explicitLow=negated.test(scope), explicitSoft=bonus.test(scope);
 const stripped=scope.replace(new RegExp(negated.source,'gi'),'');
 const imperative=key==='documents'&&(/^(?:(?:please|bitte)\s+)?(?:attach|include|submit|upload|füg[eetn]*|füge|lade|reiche|hänge|schick\w*)\b/i.test(stripped)||requestedDoc.test(stripped));
 const explicitHard=hard.test(stripped)||imperative||sharedHard||(key==='education'&&(explicitEnrollment.test(scope)||(Boolean(context)&&listedDegree.test(scope)&&!(hasNearGrad&&!hard.test(scope)))))||(key==='experience'&&explicitMax.test(scope))||(key==='documents'&&missingStops.test(scope));
 const levels=lang?uniqueLevels(scope):[];
 const conflict=qualifiedNegation.test(scope)||Number(explicitLow)+Number(explicitSoft)+Number(explicitHard)>1||(crossCategory&&explicitHard)||(counts>1&&!lang&&key!=='documents'&&explicitHard&&!((key==='education'&&(explicitEnrollment.test(scope)||(Boolean(context)&&listedDegree.test(scope)&&!(hasNearGrad&&!hard.test(scope)))))||(key==='experience'&&explicitMax.test(scope))))||levels.length>1;
 const contextRank=context?.kind==='bonus'?'bonus':context?.kind==='required'&&!crossCategory&&counts<=1||context?.kind==='documents'&&key==='documents'?'required':context&&(['profile','required'].includes(context.kind)||(context.kind==='documents'&&key==='documents'))?'listed':'mentioned';
 const rank=conflict?'ambiguous':explicitLow?'notRequired':explicitSoft?'bonus':explicitHard?'required':contextRank;
 return {quote,rank,level:levels.length===1?levels[0]:'',...(context&&(rank==='listed'||(!explicitHard&&rank==='required'))?{context:context.quote}:{})};
}
export function assessReadiness(description){
 let context=null;
 const segments=readinessLines(description).flatMap(line=>{
  const heading=line.replace(/^[#*\s]+|[:*?\s]+$/g,'').trim();
  const kind=requiredHeading.test(heading)?'required':profileHeading.test(heading)?'profile':docsHeading.test(heading)?'documents':bonusHeading.test(heading)?'bonus':'';
  if(kind){context={kind,quote:line};return [];}
  if(/^#{1,6}\s/.test(line)||/^\*\*[^*]+\*\*$/.test(line)||/^(?:what we offer|what you get|your benefits|was wir bieten|das bieten wir dir|unsere benefits|benefits|about us|the recruitment process)$/i.test(heading))context=null;
  return line.split(/;\s*|(?:,\s+|\s+—\s+|\s*\(\s*)(?=(?:ideally|idealerweise|fluency or intermediate|if available|falls vorhanden|strategy, pmo))|\band,\s*(?=(?:if available|falls vorhanden),)|,\s+and\s+(?=(?:you (?:have|bring|are)|du (?:hast|bringst|bist))\b)/i).map(s=>s.trim()).filter(Boolean).map(quote=>({quote,context}));
 });
 return Object.entries(rules).map(([key])=>{
  const scored=new Map();
  const order={required:0,restriction:0,conditional:1,timing:1,alternative:1,bonus:1,notRequired:1,listed:2,ambiguous:2,mentioned:3};
  for(const {quote,context:ctx} of segments){const result=classify(key,quote,ctx,nearGrad.test(description));if(!result)continue;const prior=scored.get(result.quote);if((prior?.rank==='bonus'&&result.rank==='required')||(prior?.rank==='required'&&result.rank==='bonus')){scored.set(result.quote,{quote:result.quote,rank:'ambiguous',level:result.level===prior.level?result.level:''});continue;}if(!prior||order[result.rank]<order[prior.rank])scored.set(result.quote,result);}
  return {key,evidence:[...scored.values()].sort((a,b)=>order[a.rank]-order[b.rank]).slice(0,6)};
 });
}
