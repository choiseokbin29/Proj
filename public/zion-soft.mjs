const services=[
['최석빈의 작품 서재','찰출판사의 작품 소개와 전자책·웹북 콘텐츠。','seokbin-story-shelf','출판·작품'],
['피프티 FIFTY · 온비 웹북','삽화와 사운드가 연결되는 인터랙티브 웹북 시제품。','fifty-onbi-webbook','출판·웹북'],
['에너지AI','현장 영업과 고객 상담을 연결하는 에너지 플랫폼。','energy-ai-mobile-seokbin','플랫폼'],
['에너지설계','태양광 모듈 배치와 설계·도면 출력。','energy-ai-module-design','설계'],
['태행서','태양광 행정서류와 설계자료를 연결하는 업무 웹。','taehaengseo-solar-docs','행정'],
['땅마이설','부지·필지와 현장 조건을 검토하는 태양광 건설 웹。','energy-ai-land-survey','부지 검토'],
['에너지AI 현장관리','리파워링·신규 부지·공사·운영 현장 기록。','energy-ai-field-desk','현장 관리'],
['내 발전소','발전소 자산과 운영 정보를 확인하는 기존 웹。','energy-ai-asset-cell-2026','발전 관리'],
['고객 제안실','건물 태양광 배치와 예상 수익을 준비하는 개발 웹。','energy-ai-customer-proposal','제안'],
['고객 상담','고객별 상담과 배치·예상 견적을 연결하는 기존 웹。','energy-ai-customer-consult','상담'],
['리파워 현장','노후 발전소 후보와 현장 기록·영업 제안 정리。','repower-field-seokbin','리파워링'],
['태양광 어닝','창 사진을 활용한 태양광 어닝 상담 시제품。','energy-ai-solar-awning','상담 시제품'],
['웹 기능 조사실','태양광 웹 개발 참고 자료와 개발 요구사항 정리。','solar-web-study','개발 지원']
];
const list=document.getElementById('service-list');
for(const [title,description,slug,category] of services){const a=document.createElement('a');a.className='service';a.href='https://'+slug+'.spry-hill-0665.chatgpt.site';a.target='_blank';a.rel='noopener';a.dataset.search=title+' '+description+' '+category;for(const [tag,text,cls] of [['small',category+' · 기존 서비스',''],['h3',title,''],['p',description.replaceAll('。','.'),''],['span','서비스 열기','visit']]){const el=document.createElement(tag);el.textContent=text;el.className=cls;a.append(el)}list.append(a)}
document.getElementById('search').addEventListener('input',e=>{const q=e.target.value.trim().toLocaleLowerCase();let count=0;for(const a of list.children){a.hidden=!a.dataset.search.toLocaleLowerCase().includes(q);if(!a.hidden)count++}document.getElementById('empty').hidden=count>0});
