const install=document.getElementById('install-app'),share=document.getElementById('share-app'),guide=document.getElementById('install-guide');let promptEvent;
const message=text=>{guide.textContent=text;guide.hidden=false};
if('serviceWorker'in navigator)navigator.serviceWorker.register('/bluehands-sw.js',{scope:'/p/bluehands'}).catch(()=>{});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event});
function installed(){install.hidden=true}
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)installed();
window.addEventListener('appinstalled',()=>{installed();message('블루핸즈태양광 아이콘이 홈 화면에 추가되었습니다.')});
install.onclick=async()=>{if(promptEvent){await promptEvent.prompt();const result=await promptEvent.userChoice;if(result.outcome==='accepted')installed();promptEvent=null;return}message(/iPhone|iPad|iPod/.test(navigator.userAgent)?'Safari에서 공유 버튼을 누르고 “홈 화면에 추가”를 선택하면 블루핸즈태양광 아이콘이 생깁니다.':'Chrome에서 이 페이지를 연 뒤 오른쪽 위 메뉴의 “앱 설치” 또는 “홈 화면에 추가”를 선택하세요. 카카오톡 등에서 열었다면 먼저 외부 브라우저로 열어주세요.')};
share.onclick=async()=>{const url=new URL('/p/bluehands',location.origin).href;try{if(navigator.share){await navigator.share({title:'블루핸즈태양광',text:'고매동 551-12 태양광 설치 제안서',url})}else{await navigator.clipboard.writeText(url);message('고객에게 전달할 링크를 복사했습니다.')}}catch(e){if(e.name!=='AbortError')message('고객 전달 주소: '+url)}};
