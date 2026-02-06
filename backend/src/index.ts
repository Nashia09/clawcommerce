import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import { config } from "./config";
import routes from "./routes";
import "./db/database"; // Initialize database
import "./listeners/eventsListener"; // Side effect import to start listener

const app = express();

app.use(cors());
app.use(bodyParser.json());

app.use("/api", routes);

app.listen(config.port, () => {
    console.log(`ClawCommerce Backend running on port ${config.port}`);
});
