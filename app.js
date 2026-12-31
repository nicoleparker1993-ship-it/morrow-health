const COLORS={Breakfast:"#e99ab8",Lunch:"#f3d66d",Dinner:"#a9c59c",Snacks:"#a9c9ed"};
const MEALS=Object.keys(COLORS);
const $=id=>document.getElementById(id);
const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const save=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
let entries=load("morrow_food",[]);
let activities=load("morrow_activities",[]);
const isoDate=(d=new Date())=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)};
let selectedDate=isoDate();
// Keep older entries visible by assigning undated legacy records to the day this build is first opened.
let migrated=false;
entries.forEach(e=>{if(!e.date){e.date=selectedDate;migrated=true;}});
activities.forEach(a=>{if(!a.dateISO){
  const parsed=a.date?new Date(a.date.split('/').reverse().join('-')):new Date();
  a.dateISO=Number.isNaN(parsed.getTime())?selectedDate:isoDate(parsed);migrated=true;
}});
if(migrated){save("morrow_food",entries);save("morrow_activities",activities);}
let measurements=load("morrow_measurements",{});
let weighIns=load("morrow_weighins",null);
if(!Array.isArray(weighIns)){
  weighIns=[];
  if(Number(measurements.weight)>0){
    weighIns.push({weight:Number(measurements.weight),date:measurements.savedAt||new Date().toLocaleDateString("en-AU"),timestamp:Date.now()});
    save("morrow_weighins",weighIns);
  }
}
let goal=Number(load("morrow_goal",2000));
let plans=load("morrow_plans",[]);
let shopping=load("morrow_shopping","");
let waterLogs=load("morrow_water",{});
let waterGoal=Number(load("morrow_water_goal",2000));
let checkins=load("morrow_checkins",{});
const fmt=n=>Number(n||0).toLocaleString("en-AU");
function dateLabel(value=selectedDate){return new Date(value+"T12:00:00").toLocaleDateString("en-AU",{weekday:"short",day:"numeric",month:"short",year:"numeric"});}
function dayEntries(){return entries.filter(e=>e.date===selectedDate);}
function dayActivities(){return activities.filter(a=>a.dateISO===selectedDate);}
function renderDateControls(){
  const today=isoDate();
  $("todayDate").textContent=selectedDate===today?"Today · "+dateLabel():dateLabel();
  $("datePicker").value=selectedDate;
  $("homeDateLabel").textContent=selectedDate===today?"Today":dateLabel();
}
function changeDate(value){if(!value)return;selectedDate=value;renderDateControls();renderFood();renderActivities();renderWater();renderCheckin();updateHome();}
$("previousDay").addEventListener("click",()=>{const d=new Date(selectedDate+"T12:00:00");d.setDate(d.getDate()-1);changeDate(isoDate(d));});
$("nextDay").addEventListener("click",()=>{const d=new Date(selectedDate+"T12:00:00");d.setDate(d.getDate()+1);changeDate(isoDate(d));});
$("todayDate").addEventListener("click",()=>$("datePicker").showPicker?$("datePicker").showPicker():$("datePicker").click());
$("datePicker").addEventListener("change",e=>changeDate(e.target.value));
renderDateControls();
const WATER_STEP=250;
function waterForDay(){return Math.max(0,Number(waterLogs[selectedDate]||0));}
function setWater(value){waterLogs[selectedDate]=Math.max(0,Math.round(value/WATER_STEP)*WATER_STEP);save("morrow_water",waterLogs);renderWater();}
function renderWater(){
  const amount=waterForDay(),goalValue=Math.max(250,waterGoal||2000),count=Math.min(24,Math.max(1,Math.ceil(goalValue/WATER_STEP))),pct=Math.min(100,Math.round(amount/goalValue*100));
  $("waterTotal").textContent=fmt(amount);$("waterGoalLabel").textContent=fmt(goalValue);$("waterGoal").value=goalValue;
  $("waterProgressFill").style.width=pct+"%";
  $("waterGlasses").innerHTML=Array.from({length:count},(_,i)=>{const threshold=(i+1)*WATER_STEP,filled=amount>=threshold;return `<button class="water-glass ${filled?"filled":""}" type="button" data-water-level="${threshold}" aria-label="Set water intake to ${threshold} millilitres" aria-pressed="${filled}"><span class="glass-water"></span><span class="glass-shine"></span></button>`}).join("");
  document.querySelectorAll("[data-water-level]").forEach(b=>b.addEventListener("click",()=>setWater(Number(b.dataset.waterLevel))));
  $("waterHint").textContent=amount>=goalValue?"Water goal reached. Lovely work! 💧":"Tap a glass to log your water, or add another 250 mL.";
  $("waterUndo").disabled=amount===0;
}
$("waterAdd").addEventListener("click",()=>setWater(waterForDay()+WATER_STEP));
$("waterUndo").addEventListener("click",()=>setWater(waterForDay()-WATER_STEP));
$("waterGoal").addEventListener("change",e=>{const n=Number(e.target.value);if(n>=250&&n<=6000){waterGoal=Math.round(n/WATER_STEP)*WATER_STEP;save("morrow_water_goal",waterGoal);renderWater();}else{e.target.value=waterGoal;}});
function renderCheckin(){
  const item=checkins[selectedDate]||{};
  ["Mood","Energy","Sleep"].forEach(key=>{document.querySelectorAll(`input[name="checkin${key}"]`).forEach(input=>{input.checked=input.value===(item[key.toLowerCase()]||"");});});
  $("checkinNotes").value=item.notes||"";
  $("checkinStatus").textContent=item.savedAt?"Saved for this day · "+item.savedAt:"Your check-in is just for you.";
  $("saveCheckin").textContent=item.savedAt?"Update my check-in":"Save my check-in";
}
$("saveCheckin").addEventListener("click",()=>{
  const selected=name=>document.querySelector(`input[name="checkin${name}"]:checked`)?.value||"";
  const mood=selected("Mood"),energy=selected("Energy"),sleep=selected("Sleep");
  if(!mood||!energy||!sleep){$("checkinStatus").textContent="Choose an answer for each question first.";return;}
  checkins[selectedDate]={mood,energy,sleep,notes:$("checkinNotes").value.trim(),savedAt:new Date().toLocaleTimeString("en-AU",{hour:"numeric",minute:"2-digit"})};
  save("morrow_checkins",checkins);renderCheckin();
});

function totals(){const day=dayEntries();return Object.fromEntries(MEALS.map(m=>[m,day.filter(e=>e.meal===m).reduce((s,e)=>s+Number(e.calories),0)]));}
function total(){return dayEntries().reduce((s,e)=>s+Number(e.calories),0);}
function updateHome(){let t=total(),pct=Math.min(100,goal?Math.round(t/goal*100):0);$("todayCalories").textContent=fmt(t);$("remainingCalories").textContent=fmt(Math.max(0,goal-t));$("ringPercent").textContent=pct+"%";$("dailyRing").style.setProperty("--progress",pct+"%");}
function renderFood(){
 const sums=totals(),t=total();$("pieTotal").textContent=fmt(t);$("chartTotalLabel").textContent=fmt(t)+" kcal";$("foodGoalLabel").textContent=fmt(goal);$("calorieGoal").value=goal;
 let start=0,parts=[];MEALS.forEach(m=>{let deg=t?sums[m]/t*360:0;parts.push(`${COLORS[m]} ${start}deg ${start+deg}deg`);start+=deg;});
 $("mealPie").style.background=t?`conic-gradient(${parts.join(",")})`:"conic-gradient(#eee7e2 0deg 360deg)";
 $("mealLegend").innerHTML=MEALS.map(m=>`<div class="legend-row"><i class="legend-dot" style="background:${COLORS[m]}"></i><span>${m}</span><b>${t?Math.round(sums[m]/t*100):0}%</b></div>`).join("");
 $("mealCards").innerHTML=MEALS.map(m=>{let items=entries.filter(e=>e.meal===m);return `<button class="meal-card" data-meal="${m}"><i class="meal-color" style="background:${COLORS[m]}"></i><span class="meal-info"><b>${m}</b><small>${items.length?items.length+" item"+(items.length===1?"":"s"):"Nothing logged yet"}</small></span><span class="meal-kcal">${fmt(sums[m])} kcal　›</span></button>`}).join("");
 document.querySelectorAll("[data-meal]").forEach(b=>b.addEventListener("click",()=>showMeal(b.dataset.meal)));
 updateHome();
}
function showMeal(meal){let items=dayEntries().filter(e=>e.meal===meal);$("mealDialogTitle").textContent=meal;$("mealDialogItems").innerHTML=items.length?items.map(e=>`<div class="food-entry"><span>${escapeHtml(e.name)}</span><b>${fmt(e.calories)} kcal</b><button data-delete="${e.id}">Remove</button></div>`).join(""):`<p class="muted">No foods logged for ${meal.toLowerCase()} yet.</p>`;$("mealDialog").showModal();document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>{entries=entries.filter(e=>e.id!==b.dataset.delete);save("morrow_food",entries);$("mealDialog").close();renderFood();}));}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showTab(tab){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+tab));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.tab===tab));if(tab==="food")renderFood();}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.go)));
function openFood(){ $("foodDialog").showModal(); }
$("addFoodTop").addEventListener("click",openFood);
$("foodForm").addEventListener("submit",e=>{e.preventDefault();let name=$("foodName").value.trim(),cal=Number($("foodCalories").value),meal=$("foodMeal").value;if(!name||!Number.isFinite(cal)||cal<0)return;entries.push({id:Date.now().toString(),name,calories:cal,meal,date:selectedDate});save("morrow_food",entries);$("foodDialog").close();$("foodForm").reset();renderFood();});
$("closeMealDialog").addEventListener("click",()=>$("mealDialog").close());
$("calorieGoal").addEventListener("change",e=>{let n=Number(e.target.value);if(n>=500&&n<=6000){goal=n;save("morrow_goal",goal);renderFood();}});
$("addActivity").addEventListener("click",()=>{let name=$("activityName").value.trim(),minutes=Number($("activityMinutes").value);if(!name||minutes<1)return;activities.unshift({name,minutes,date:dateLabel(selectedDate),dateISO:selectedDate});save("morrow_activities",activities);$("activityName").value="";$("activityMinutes").value="";renderActivities();});
function renderActivities(){const day=dayActivities();$("activityList").innerHTML=day.length?day.map(a=>`<div class="meal-card"><span class="meal-info"><b>${escapeHtml(a.name)}</b><small>${a.date}</small></span><b class="meal-kcal">${a.minutes} min</b></div>`).join(""):`<p class="muted">No movement logged for this day yet.</p>`;}
$("saveMeasurements").addEventListener("click",()=>{
  ["height","chest","waist","hips","thigh","arm"].forEach(k=>{let v=$(k).value;if(v!=="")measurements[k]=Number(v)});
  measurements.measurementsSavedAt=new Date().toLocaleDateString("en-AU");
  save("morrow_measurements",measurements);
  $("measurementStatus").textContent="Measurements saved · "+measurements.measurementsSavedAt;
});

$("saveWeighIn").addEventListener("click",()=>{
  const weight=Number($("weight").value);
  const goalWeight=Number($("goalWeight").value);
  if(!Number.isFinite(weight)||weight<=0||weight>500){$("weighInStatus").textContent="Please enter a valid weight in kg.";return;}
  if(goalWeight>0){measurements.goalWeight=goalWeight;save("morrow_measurements",measurements);}
  const now=new Date();
  weighIns.push({weight,date:now.toLocaleDateString("en-AU",{day:"numeric",month:"short",year:"numeric"}),timestamp:now.getTime()});
  weighIns.sort((a,b)=>a.timestamp-b.timestamp);
  save("morrow_weighins",weighIns);
  $("weighInStatus").textContent="Weigh-in saved · "+weighIns[weighIns.length-1].date;
  renderWeightProgress();
});

function renderWeightProgress(){
  const sorted=[...weighIns].sort((a,b)=>a.timestamp-b.timestamp);
  const summary=$("weightSummary"),chart=$("weightChart");
  if(!sorted.length){
    summary.innerHTML="";
    chart.innerHTML='<p class="history-empty">Your first weigh-in will appear here. Add your weight above to start your chart.</p>';
    return;
  }
  const first=sorted[0].weight,last=sorted[sorted.length-1].weight;
  const change=last-first;
  const changeText=(change<0?"−":change>0?"+":"")+Math.abs(change).toFixed(1)+" kg";
  summary.innerHTML=`<div class="weight-stat"><span>Latest</span><strong>${last.toFixed(1)} <small>kg</small></strong></div><div class="weight-stat"><span>Change since first</span><strong class="${change<=0?"weight-down":"weight-up"}">${changeText}</strong></div><div class="weight-stat"><span>Check-ins</span><strong>${sorted.length}</strong></div>`;
  const values=sorted.map(x=>x.weight);
  const min=Math.min(...values),max=Math.max(...values);
  const spread=Math.max(2,max-min);
  const floor=Math.max(0,min-spread*.35);
  const ceiling=max+spread*.35;
  chart.innerHTML=`<div class="bar-chart" role="img" aria-label="Weight progress chart with ${sorted.length} weigh-ins">${sorted.map((item,i)=>{
    const height=Math.max(12,((item.weight-floor)/(ceiling-floor))*100);
    return `<div class="bar-column"><span class="bar-value">${item.weight.toFixed(1)}</span><div class="bar-track"><div class="bar-fill" style="height:${height}%"></div></div><span class="bar-date">${escapeHtml(item.date)}</span></div>`;
  }).join("")}</div><p class="chart-hint">Your chart updates each time you save a new weigh-in. Fortnightly check-ins are a helpful rhythm, but you can record whenever you need to.</p>`;
}

function initMeasurements(){
  ["height","chest","waist","hips","thigh","arm"].forEach(k=>{if(measurements[k]!=null)$(k).value=measurements[k]});
  if(measurements.goalWeight!=null)$("goalWeight").value=measurements.goalWeight;
  if(measurements.measurementsSavedAt)$("measurementStatus").textContent="Last saved "+measurements.measurementsSavedAt;
  if(weighIns.length){$("weight").value=weighIns[weighIns.length-1].weight;$("weighInStatus").textContent="Last weigh-in · "+weighIns[weighIns.length-1].date;}
  renderWeightProgress();
}
$("addPlan").addEventListener("click",()=>{let idea=prompt("What meal would you like to plan?");if(idea&&idea.trim()){plans.push(idea.trim());save("morrow_plans",plans);renderPlans();}});
function renderPlans(){$("planList").innerHTML=plans.map((p,i)=>`<div class="plan-row">♡　${escapeHtml(p)} <button class="text-button" data-plan-delete="${i}">Remove</button></div>`).join("")||`<p class="muted">Your planned meals will appear here.</p>`;document.querySelectorAll("[data-plan-delete]").forEach(b=>b.addEventListener("click",()=>{plans.splice(Number(b.dataset.planDelete),1);save("morrow_plans",plans);renderPlans();}));}
$("shoppingNotes").value=shopping;$("saveShopping").addEventListener("click",()=>{shopping=$("shoppingNotes").value;save("morrow_shopping",shopping);$("saveShopping").textContent="Saved ✓";setTimeout(()=>$("saveShopping").textContent="Save shopping list",1500);});
renderDateControls();renderFood();renderActivities();renderWater();renderCheckin();renderPlans();initMeasurements();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));

let lastScroll=window.scrollY;let scrollTick=false;
window.addEventListener("scroll",()=>{if(scrollTick)return;scrollTick=true;requestAnimationFrame(()=>{const y=window.scrollY;const nav=document.querySelector(".bottom-nav");const focused=document.activeElement&&["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName);if(nav&&!focused){if(y>lastScroll+5&&y>100)nav.classList.add("nav-hidden");else if(y<lastScroll-5)nav.classList.remove("nav-hidden");}lastScroll=y;scrollTick=false;});},{passive:true});
document.querySelectorAll("input,textarea,select").forEach(el=>{el.addEventListener("focus",()=>document.querySelector(".bottom-nav")?.classList.add("nav-hidden"));el.addEventListener("blur",()=>document.querySelector(".bottom-nav")?.classList.remove("nav-hidden"));});
