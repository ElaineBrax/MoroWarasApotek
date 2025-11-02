require('dotenv').config();
const express = require("express")
const app = express();
const { connectDB } = require("./Database/DB");
app.use(express.json());
connectDB();

app.use(express.urlencoded({ extended: true }));
const cors = require("cors");
const router = require("./Routes/router");


app.use(
    cors({
      origin: "http://localhost:5173",
      optionsSuccessStatus: 200,
    })
);

app.use("/api", router.default);

const port = 3000;
app.listen(port, function () {
  console.log(`listening on port ${port}...`);
});