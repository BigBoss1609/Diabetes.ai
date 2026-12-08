const form=document.querySelector('#form'),result=document.querySelector('#result');
form.addEventListener('submit',async event=>{
 event.preventDefault();result.textContent='Memproses prediksi...';
 const payload=Object.fromEntries(new FormData(form).entries());
 try{const response=await fetch('/api/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await response.json();
 if(!response.ok){result.textContent=data.error+'\n'+JSON.stringify(data.fields||{},null,2);return}
 const rf=data.results.random_forest,lr=data.results.logistic_regression;
 const pct=x=>(100*x).toFixed(1)+'%';
 result.textContent=`Random Forest: kelas ${rf.class_code} | Probabilitas kelas 1: ${pct(rf.probability_class_1)}\nLogistic Regression: kelas ${lr.class_code} | Probabilitas kelas 1: ${pct(lr.probability_class_1)}\n\n${data.note}`;
 }catch(err){result.textContent='Gagal menghubungi server: '+err.message}
});
