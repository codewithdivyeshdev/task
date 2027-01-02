const express=require('express');
const app=express();
const port=3000;
app.use(express.urlencoded({extended:false}));
app.use((req,res,next)=>{
    console.log("hello from middleware");
    return res.json({"msg":"hello from middleware"});
});
app.listen(port,()=>{
    console.log(`Server is running on http://localhost:${port}`);
});
