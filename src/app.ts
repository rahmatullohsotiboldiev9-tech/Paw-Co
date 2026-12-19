import cors from "cors";
import express from "express";
import path from "path";
import router from "./router";
import routerAdmin from "./router-Admin";
import morgan from "morgan";
import { MORGAN_FORMAT } from "./libs/utils/config";
import cookieParser from "cookie-parser";
import session from "express-session";
import ConnectMongoDB from "connect-mongodb-session";
import { T } from "./libs/types/common";

const MongoDBStore = ConnectMongoDB(session);
const store = new MongoDBStore({
    uri: String(process.env.MONGO_URL),
    collection: "sessions",
});

/**  1. ENTERANCE **/
const app = express();
app.use(express.static(path.join(__dirname, "public"))); // Public Folder
app.use("/uploads", express.static(path.join("./uploads"))); // Uploads Folder
app.use(express.urlencoded({ extended: true })); // Traditional API
app.use(express.json()); // Rest API
app.use(
    cors({
        credentials: true,
        origin: ["http://localhost:3000", "http://172.30.1.85:3000"],
    })
);
app.use(cookieParser());
app.use(morgan(MORGAN_FORMAT));

/**  2. SESSIONS **/
app.use(
    session({
        secret: String(process.env.SESSION_SECRET),
        cookie: {
            maxAge: 1000 * 3600 * 6, // 6 hours
        },
        store: store,
        resave: true, // 10:30 auth = > 13:30
        saveUninitialized: true,
    }),
);

app.use(function (req, res, next) {
    const sessionInstance = req.session as T;
    res.locals.member = sessionInstance.member;
    next();
});

/**  3. VIEWS    **/
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

/**  4. ROUTERS **/

app.use("/admin", routerAdmin); // BSSR
app.use("/", router); // SPA: REACT

export default app;