let people = [];
let items = [];

const personInput = document.getElementById("personInput");
const peopleList = document.getElementById("peopleList");

const itemName = document.getElementById("itemName");
const itemPrice = document.getElementById("itemPrice");
const itemsContainer = document.getElementById("itemsContainer");

const resultsList = document.getElementById("resultsList");
const grandTotalDisplay = document.getElementById("grandTotalDisplay");

const taxInput = document.getElementById("taxInput");
const tipInput = document.getElementById("tipInput");

const receiptInput = document.getElementById("receiptInput");
const scanBtn = document.getElementById("scanBtn");
const scanStatus = document.getElementById("scanStatus");

const assignmentStatus = document.getElementById("assignmentStatus");


// EVENTS

document.getElementById("addPersonBtn").addEventListener("click", addPerson);
document.getElementById("addItemBtn").addEventListener("click", addItem);
document.getElementById("assignAllBtn").addEventListener("click", assignAllItems);

taxInput.addEventListener("input", calculateTotal);
tipInput.addEventListener("input", calculateTotal);

scanBtn?.addEventListener("click", scanReceipt);


// ENTER KEY FOR PERSON INPUT
personInput.addEventListener("keydown", e => {

if(e.key === "Enter"){

e.preventDefault();
addPerson();
personInput.focus();

}

});


// ADD PERSON

function addPerson(){

const name = personInput.value.trim();

if(!name || people.includes(name)) return;

people.push(name);

personInput.value="";

renderPeople();
renderItems();
calculateTotal();

}


// REMOVE PERSON

function removePerson(name){

people = people.filter(p=>p!==name);

items.forEach(item=>{
item.assignedTo = item.assignedTo.filter(p=>p!==name);
});

renderPeople();
renderItems();
calculateTotal();

}


// RENDER PEOPLE

function renderPeople(){

peopleList.innerHTML = people.map(p=>`
<div class="person-tag">
${p}
<span class="remove-btn" onclick="removePerson('${p}')">&times;</span>
</div>
`).join("");

}


// ADD ITEM

function addItem(){

const name = itemName.value.trim();
const price = parseFloat(itemPrice.value);

if(!name || price<=0) return;

items.push({
id:Date.now(),
name,
price,
qty:1,
assignedTo:[]
});

itemName.value="";
itemPrice.value="";

renderItems();
calculateTotal();

}


// CHANGE QUANTITY

function changeQty(id,delta){

const item = items.find(i=>i.id===id);

item.qty += delta;

if(item.qty<1) item.qty=1;

renderItems();
calculateTotal();

}


// DELETE ITEM

function deleteItem(id){

items = items.filter(i=>i.id!==id);

renderItems();
calculateTotal();

}


// SPLIT EQUALLY

function splitEqually(id){

const item = items.find(i=>i.id===id);

item.assignedTo = [...people];

renderItems();
calculateTotal();

}


// ASSIGN ALL ITEMS

function assignAllItems(){

items.forEach(item=>{
item.assignedTo = [...people];
});

renderItems();
calculateTotal();

}


// TOGGLE PERSON ASSIGNMENT

function toggleAssign(id,person){

const item = items.find(i=>i.id===id);

if(item.assignedTo.includes(person)){
item.assignedTo = item.assignedTo.filter(p=>p!==person);
}else{
item.assignedTo.push(person);
}

renderItems();
calculateTotal();

}


// RENDER ITEMS

function renderItems(){

itemsContainer.innerHTML = items.map(item=>{

const chips = people.map(person=>{

const selected = item.assignedTo.includes(person);

return `
<span class="chip ${selected?"selected":""}"
onclick="toggleAssign(${item.id},'${person}')">
${person}
</span>
`;

}).join("");

return `

<div class="item-row">

<div class="item-header">
<span>${item.name}</span>
<span>₹${(item.price*item.qty).toFixed(2)}</span>
</div>

<div class="quantity-row">
<button class="qty-btn" onclick="changeQty(${item.id},-1)">-</button>
<span>${item.qty}</span>
<button class="qty-btn" onclick="changeQty(${item.id},1)">+</button>
</div>

<div class="assignee-chips">
${chips}
</div>

<div class="item-actions">
<button class="split-btn" onclick="splitEqually(${item.id})">
Split equally
</button>

<button class="delete-btn" onclick="deleteItem(${item.id})">
Delete
</button>
</div>

</div>

`;

}).join("");

}


// CALCULATE TOTAL

function calculateTotal(){

let totals={};
people.forEach(p=>totals[p]=0);

let subtotal=0;
let assignedTotal=0;

items.forEach(item=>{

const totalPrice = item.price * item.qty;

subtotal+=totalPrice;

if(item.assignedTo.length>0){

assignedTotal += totalPrice;

const split = totalPrice / item.assignedTo.length;

item.assignedTo.forEach(p=>{
totals[p]+=split;
});

}

});


const tax = parseFloat(taxInput.value)||0;
const tip = parseFloat(tipInput.value)||0;


// ASSIGNMENT STATUS

assignmentStatus.innerText =
"Assigned ₹"+assignedTotal.toFixed(2)+
" / ₹"+subtotal.toFixed(2);

if(assignedTotal<subtotal){
assignmentStatus.style.color="red";
assignmentStatus.innerText+=" ⚠ Some items not assigned";
}else{
assignmentStatus.style.color="green";
}


// RESULTS

let html="";

people.forEach(p=>{

let share = totals[p];

let taxShare = subtotal ? tax*(share/subtotal) : 0;
let tipShare = subtotal ? tip*(share/subtotal) : 0;

let total = share + taxShare + tipShare;

if(total>0){

html+=`
<div class="result-row">
<span>${p}</span>
<span>₹${total.toFixed(2)}</span>
</div>
`;

}

});

resultsList.innerHTML = html || "Add items and assign them";

grandTotalDisplay.textContent = `₹${(subtotal+tax+tip).toFixed(2)}`;

}


// AI RECEIPT SCAN

async function scanReceipt(){

const file = receiptInput.files[0];

if(!file) return;

scanStatus.innerText="Scanning receipt...";

const result = await Tesseract.recognize(file,'eng',{
logger:m=>{
if(m.progress){
scanStatus.innerText="Scanning "+Math.round(m.progress*100)+"%";
}
}
});

const text = result.data.text;

scanStatus.innerText="Receipt scanned";

parseReceipt(text);

}


// PARSE RECEIPT

function parseReceipt(text){

const lines = text.split("\n");

lines.forEach(line=>{

const match = line.match(/(.*?)(\d+\.\d{2}|\d+)$/);

if(!match) return;

let name = match[1].trim();
let price = parseFloat(match[2]);

if(!name || price<=0) return;

let lower = name.toLowerCase();

if(lower.includes("tax")){
taxInput.value = price;
return;
}

if(lower.includes("total") || lower.includes("subtotal")){
return;
}

items.push({
id:Date.now()+Math.random(),
name:name,
price:price,
qty:1,
assignedTo:[]
});

});

renderItems();
calculateTotal();

}