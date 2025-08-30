// ADEX.js
import { db } from "./fireConfig.js";
import {
  query,
  where,
  getDocs,
  addDoc,
  collection,
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc,
  getDoc,
  setDoc,
  arrayUnion,
} from "https://www.gstatic.com/firebasejs/11.5.0/firebase-firestore.js";

// --- DOM references ---
const presentBut     = document.querySelector('.present');
const absentBut      = document.querySelector('.absent');
const attendanceBut  = document.querySelector('.get-attendance-btn');
const displayPage    = document.querySelector('.adexDispy');
const courseSelect   = document.querySelector('.input-field');
const startDateInput = document.getElementById('date-input1');
const endDateInput  = document.getElementById('date-input2');

//portal code
const portal = document.getElementById('portal');
const portalPage = document.querySelector('.portal');
const portalCourse = document.querySelector('.course');
const portalInt = document.querySelector('.portal-interval')
const portalClose = document.querySelector('.task-cancel');
const portalOpen = document.querySelector('.task-open');

async function openPortal(CD,startTime,endTime){
  try{
    const cours = CD.split('_')[0];
    const docm = doc(db,'Portal',cours);
    await setDoc(docm,{
      [CD]:arrayUnion({startTime,endTime})
    },{merge: true});
    alert('successfully opened Portal');
    console.log('Portal opened successfully');
    const timeDiff = (Number(endTime) - Number(startTime))*1000;
    setTimeout(()=>{
      console.log('timeout for portal opening...');
    },timeDiff);
  }catch(err){
    console.error('Error at portal send timeInter : ',err.message);
    alert('Error Portal not opened maybe due to internet connection, contact ADEX if error presist');
  }
}

//portal function
async function Portal(){
  portal.addEventListener('click',()=>{
    portalPage.style.display = 'flex';
    portalCourse.textContent = courseSelect.value;
  });
  
  courseSelect.addEventListener('change',(e)=>{
    portalCourse.textContent = e.target.value;
  });
  
  portalClose.addEventListener('click',()=>{
    portalPage.style.display = 'none';
    portalTime.innerHTML = '';
    portalInt.innerHTML = '';
  });
  const time = new Date();
  portalOpen.addEventListener('click',async()=>{
    //check for onfilled inputs
    const course = portalCourse.textContent;
    const inter = portalInt.value;
    if(inter < 15 || inter > 25){
      return alert('Error interval must be between 15 min and 25 min');
    }
    if(!course || !inter) return alert('make sure to fill all fields!');
    
    const currentTime = parseInt(time.getHours()*3600 + time.getMinutes()*60 + time.getSeconds());
    const int = inter*60;
    const closeTime = currentTime + int;
    const date = getFormattedDate();
    const CD = `${course}_${date}`;
    try{
      await openPortal(CD,currentTime,closeTime);
    }catch(err){
      console.error('Error check network',err.message);
      alert('Error check network');
    }
  });
}

let state = false;
const review = document.getElementById('review');
const feedbackCancle = document.querySelector('.feedback-cancle');
const feedbackSection = document.querySelector('.feedback-section');
const feedbackName = document.querySelector('.input-name');
const feedbackEmail = document.querySelector('.input-email');
const feedbackTxt = document.querySelector('.form-text');
const task = document.getElementById('task');
const toogleTask = document.querySelector('.toogle-task');
const spinnerContainer = document.querySelector('.spinner-container');
let toogleTaskSt = true;




let currentTableHTML = '';  // for print/download
let le;
window.addEventListener('DOMContentLoaded', async () => {
  await Portal();
  displayReview();
  const toogle = document.querySelector('.togBut');
  const titlePage = document.querySelector('.title');
  let state = true;

  toogle.addEventListener('click', () => {
    if (state) {
      titlePage.style.height = '80px';
      toogle.innerHTML = '🔽';
    } else {
      titlePage.style.height = '150px';
      toogle.innerHTML = '🔼';
    }
    state = !state;
  });
  
  task.addEventListener('click',()=>{
    if(toogleTaskSt){
      toogleTask.style.width = '30%';
      toogleTaskSt = !toogleTaskSt
    }else{
      toogleTask.style.width = '0';
      toogleTaskSt = !toogleTaskSt;
    }
  })
});

//review section
async function displayReview(){
  feedbackCancle.addEventListener('click',()=>{
    feedbackSection.style.display = state? 'none':'flex';
    state = !state;
  });
  review.addEventListener('click',()=>{
    feedbackSection.style.display = state? 'none':'flex';
    state = !state;
  });
  const feedbackForm = document.getElementById('feedback-form');
  if(feedbackForm){
    feedbackForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      
      if(!navigator.onLine) return alert('You are offline.')
      try{
        const reviewTxt = collection(db,'review');
        const name = feedbackName.value;
        const email = feedbackEmail.value;
        const text = feedbackTxt.value;
        
        if(!name || !text) return alert('make sure to enter your name and text message');
        if(email){
          await addDoc(reviewTxt,{
            name,
            email,
            text,
          });
          alert('Sent successfully!')
        }else{
          await addDoc(reviewTxt,{
            name,
            text,
          });
          alert('Sent successfully!')
        }
      }catch(err){
        console.log('Error message: '+ err);
        alert('error sending message')
      }
    });
  }
}

const imageryUserDeptObj = {};

async function getDept(course,date){
  const dept = doc(db,course,date,'DP','deptList');
  try{
    const Dept = await getDoc(dept);
    if(Dept.exists()){
      const result = Dept.data();
      return result.deptName || [];
    }
    console.log('Not found');
  }catch(err){
    console.log('Error from getDept  : ',err);
  }
}

async function verifyCD(course,date,dept,deptPath){
  const docm = doc(db,course,date,dept,deptPath);
  const verifiedDate = await getDoc(docm);
  if(verifiedDate.exists()){
    return verifiedDate.data() || false;
  }else{
    return false;
  }
}


// --- Fetch and merge attendance + user list ---
let attSnap,usrSnap;
async function fetchAttendance(dept,course,date) {
  const attCol = collection(db,course,date,dept);
  
  const usrCol = collection(db,'UNIUYO','100',dept);

  [attSnap, usrSnap] = await Promise.all([
    getDocs(attCol),
    getDocs(usrCol)
  ]);
  imageryUserDeptObj[`${dept}100`] = usrSnap;
  // Map of regNumber → timestamp
  const presentMap = new Map();
  attSnap.docs.forEach(doc=> presentMap.set(doc.data().regNm, doc.data().timestamp) )
  console.log('presemtMap:',presentMap)

  // Build merged list:
  const merged = [];
  usrSnap.docs.forEach(doc => {
    const u = doc.data();
    merged.push({
      name: u.name,
      regNumber: u.regNm,
      status: presentMap.has(u.regNm) ? "Present" : "Absent",
      timestamp: presentMap.get(u.regNm) || null
    });
  });

  return merged;
}

// --- Build an HTML table from records ---
function buildTable(records, showStatus = true, showTime = true,size) {
  let html = `<table style="width:100%;border-collapse:collapse;margin-top:10px">
    <thead style="background:#1f5c1c;color:white">
      <tr>
        <th style="padding:8px;border:1px solid #ccc">Name</th>
        <th style="padding:8px;border:1px solid #ccc">Reg No.</th>`;
  if (showStatus) html += `<th style="padding:8px;border:1px solid #ccc">Status</th>`;
  if (showTime)   html += `<th style="padding:8px;border:1px solid #ccc">Timestamp</th>`;
  if(size) html += `<th style="padding:8px;border:1px solid #ccc">%presence</th>`;
  html += `</tr></thead><tbody>`;
  records.forEach(r => {
    html += `<tr>
      <td style="padding:8px;border:1px solid #ccc">${r.name}</td>
      <td style="padding:8px;border:1px solid #ccc">${r.regNumber}</td>`;
    if (showStatus) {
      html += `<td style="padding:8px;border:1px solid #ccc">${r.status}</td>`;
    }
    if (showTime) {
      const txt = r.timestamp
        ? new Date(r.timestamp.seconds * 1000).toLocaleString()
        : "-";
      html += `<td style="padding:8px;border:1px solid #ccc">${txt}</td>`;
    }
    if(size){
      const percent = Math.floor(parseFloat(r.status)/size*100);
      html += `<td style="padding:8px;border:1px solid #ccc">${percent}%</td>`;
    }
    html += `</tr>`;
  });

  html += `</tbody></table>`;
  return html;
}

// --- Core view logic ---
async function renderView(filterStatus = null,allRecs,dept) {
   try {
    const viewRecs = filterStatus
      ? allRecs.filter(r => r.status === filterStatus)
      : allRecs;

    if (viewRecs.length === 0) {
      displayPage.innerHTML += filterStatus
        ? `
        <h3>${dept}</h2> 
        No ${filterStatus.toLowerCase()} students.`
        : `<h3>${dept}</h2>No records found.`;
    } else {
      // decide which columns: status/time for full; only time for present/absent
      const showStatus = !filterStatus;  
      const showTime   = false;
      let datePrinted = getFormattedDate();
      displayPage.innerHTML  += `
    <h2>ADEX [Academic Data Express...]</h2>
    <h3>${dept}</h3>
    <p>Date : ${datePrinted}</p>
    `;
      currentTableHTML += `
    <h2>ADEX [Academic Data Express...]</h2>
    <h3>${dept}</h3>
    <p>Date : ${datePrinted}</p>
    `;
      currentTableHTML += buildTable(viewRecs,true,false);
      const elem = buildTable(viewRecs,true,false);
      displayPage.innerHTML += elem;
    }
  } catch (err) {
    console.error(err);
    alert("Error loading attendance: " + err.message);
  }
}
function isOneWeekApart(date1, date2) {
  const [d1, m1, y1] = date1.split('/').map(Number);
  const [d2, m2, y2] = date2.split('/').map(Number);

  const firstDate = new Date(y1, m1 - 1, d1);
  const secondDate = new Date(y2, m2 - 1, d2);

  const diffInMs = Math.abs(firstDate - secondDate);
  const diffInDays = diffInMs / (1000 * 60 * 60 * 24);

  return diffInDays >= 7;
}
function getFormattedDate() {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
  const year = now.getFullYear();
  return `${day}/${month}/${year}`;
}
async function main(course,date,state){
  displayPage.innerHTML = '';
  currentTableHTML = '';
  console.log('running');
  const verify = await verifyCD(course,date,'DP','deptList');
  if(!verify){
    attendanceBut.disabled = false;
    presentBut.disabled = false;
    absentBut.disabled = false;
    spinnerContainer.style.display = 'none'; 
    return alert('not found!');
  } 
  
  const departArr = await getDept(course,date);
  console.log(departArr);
  spinnerContainer.style.display = 'none'; 
  console.log('Department array:',departArr);
  for(let i = 0; i < departArr.length; i++){
    const arrDept = await fetchAttendance(departArr[i],course,date);
    await renderView(state,arrDept,departArr[i]);
  };
  attendanceBut.disabled = false;
  presentBut.disabled = false;
  absentBut.disabled = false;
  
  const confirmDate = getFormattedDate();
  const confirm = isOneWeekApart(date,confirmDate);
  if(!confirm){
    alert('Disclaimer! ...some students may not have sync up data,... getting attendance one to two weeks after class is preferable.');
  }
}
async function getImageryUsers(dept) {
  const collect = collection(db,'UNIUYO','100',dept);
  let userArr;
  try {
    if(imageryUserDeptObj[`${dept}100`]){
      console.log('getImageryUsers from offline '+`${dept}100`);
      userArr = imageryUserDeptObj[`${dept}100`];
    }else{
      userArr = await getDocs(collect)
    }
    if (!userArr.empty) {
      return userArr.docs.map(doc => {
        const data = doc.data();
        return {
          name: data.name,
          regNumber: data.regNm,
          status: 0
        };
      });
    } else {
      return [];
    }
  } catch (err) {
    console.log(err);
    return [];
  }
}
async function getStudentsAttd(dept, course, date) {
  const docms = collection(db, course, date,dept);
  try {
    const imdeptAttd = await getDocs(docms);
    if (!imdeptAttd.empty){
      return imdeptAttd.docs.map(doc => doc.data().regNm) || [];
    } else {
      return [];
    }
  } catch (err) {
    console.log(err);
    return [];
  }
}
async function coursesDate(course){
  const data = doc(db,course,'date');
  const snapShot = await getDoc(data);
  le = snapShot.data().date;
}

async function mainn(course,sCD,eCD) {
  displayPage.innerHTML = '';
  currentTableHTML = '';
  const arr = await getDept(course, sCD);
  console.log('Departments found:', arr);

  await coursesDate(course); // Get all course_date IDs once
  console.log('All course dates:', le);
  const indexSt = le.findIndex(id=> id === sCD);
  const indexEn = le.findIndex(id=> id === eCD);
  if(indexSt === -1){
    attendanceBut.disabled = false;
    spinnerContainer.style.display = 'none';
    return alert('Starting data is not valid');
  }
  if(indexEn === -1){
    console.log('endDate:',eCD,le);
    attendanceBut.disabled = false;
    spinnerContainer.style.display = 'none';
    return alert('Ending date is not valid');
  }
  const leArr = le.slice(indexSt,indexEn+1);
  
  for (let i = 0; i < arr.length; i++) {
    const dept = arr[i];
    const imUsers = await getImageryUsers(dept);
    console.log('Users in', dept, imUsers);

    for (let k = 0; k < leArr.length; k++) {
      const courseDateId = leArr[k];
      const studentsRegs = await getStudentsAttd(dept, course, courseDateId);
      console.log(`Attendance for ${dept} on ${courseDateId}:`, studentsRegs);

      for (let reg of studentsRegs) {
        const student = imUsers.find(item => item.regNumber === reg);
        if (student) {
          student.status++;
        }
      }
    }
    
    let datePrinted = getFormattedDate();
    displayPage.innerHTML += `
    <h2>ADEX [Academic Data Express...]</h2>
    <h3>${dept}  <code>Number of class ${leArr.length} </code></h3>
    <p>Date : ${datePrinted}</p>
    `;
    currentTableHTML += `
    <h2>ADEX [Academic Data Express...]</h2>
    <h3>${dept}  <code>Number of class ${leArr.length} </code></h3>
    <p>Date : ${datePrinted}</p>
    `;
    currentTableHTML += buildTable(imUsers,true,false,leArr.length);
    const elem = buildTable(imUsers,true,false,leArr.length);
    displayPage.innerHTML += elem;
    attendanceBut.disabled = false;
  }
  spinnerContainer.style.display = 'none';
}

// --- Button wiring ---
attendanceBut.addEventListener('click', async(e) =>{
  e.preventDefault();
  const course = courseSelect.value;
  const startDate = startDateInput.value;
  if(!course || !startDate) return alert('make sure to fill in field');
  attendanceBut.disabled = true;
  spinnerContainer.style.display = 'block';
  const [sy,sm,sd] = startDate.split("-");
  const start = `${sd}${sm}${sy}`;
  const endDate = endDateInput.value;
  if(!endDate) return await main(course,start,null,sd);
  const [ey, em, ed] = endDate.split("-");
  const end = `${ed}${em}${ey}`;
  await mainn(course,start,end);
});          // full
presentBut.addEventListener('click', async() =>{
  const course = courseSelect.value;
  const startDate = startDateInput.value;
  if(!course || !startDate) return alert('make sure to fill in field');
  if(!navigator.onLine) return alert('You are offline')
  presentBut.disabled = true;
  spinnerContainer.style.display = 'block';
  const [sy,sm,sd] = startDate.split("-").map(Number);
  const start = `${sd}${sm}${sy}`;
  await main(course,start,'Present');
});   // only present
absentBut.addEventListener('click', async() =>{
  const course = courseSelect.value;
  const startDate = startDateInput.value;
  if(!course || !startDate) return alert('make sure to fill in field');
  absentBut.disabled = true;
  spinnerContainer.style.display = 'block';
  const [sy,sm,sd] = startDate.split("-").map(Number);
  const start = `${sd}${sm}${sy}`;
  await main(course,start,'Absent');
});    // only absent

// --- Print & Download (reuse currentTableHTML) ---
window.printAttendance = function () {
  if (!currentTableHTML) return alert("No table to print!");
  const w = window.open("", "_blank");
  w.document.write(`<html><body>${currentTableHTML}</body></html>`);
  w.document.close();
  w.print();
};

window.downloadAttendance = function () {
  if (!currentTableHTML) return alert("No data to download!");
  const blob = new Blob([currentTableHTML], { type: "text/html" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = "attendance.html";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
