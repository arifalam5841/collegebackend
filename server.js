// const express = require("express");
// const cors = require("cors");
// const multer = require("multer");
// const fs = require("fs");
// const path = require("path");
// const PDFDocument = require("pdfkit");
// const sharp = require("sharp");
// const { randomUUID } = require("crypto"); // ✅ built-in uuid replacement

// const app = express();

// /* ================= BASIC ================= */
// app.use(cors());
// app.use(express.json());

// const PORT = 5000;

// /* ================= FOLDERS ================= */
// const pdfDir = path.join(__dirname, "pdfs");
// const imgDir = path.join(__dirname, "imgs");

// if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir);
// if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir);

// /* ================= STATIC ================= */
// app.use("/pdfs", express.static(pdfDir));
// app.use("/imgs", express.static(imgDir));

// /* ================= MULTER ================= */
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, imgDir),
//   filename: (req, file, cb) => {
//     const ext = path.extname(file.originalname);
//     cb(null, randomUUID() + ext); // ✅ unique name
//   },
// });

// const upload = multer({ storage });

// /* ================= HELPERS ================= */

// // image → pdf
// const imageToPdf = async (imgPath, pdfPath) => {
//   return new Promise(async (resolve) => {
//     const meta = await sharp(imgPath).metadata();

//     const doc = new PDFDocument({
//       size: [meta.width, meta.height],
//       margin: 0,
//     });

//     const stream = fs.createWriteStream(pdfPath);
//     doc.pipe(stream);

//     doc.image(imgPath, 0, 0);
//     doc.end();

//     stream.on("finish", resolve);
//   });
// };

// /* ================= ROUTES ================= */

// /* ===== CREATE NOTICE ===== */
// app.post("/api/notices", upload.single("file"), async (req, res) => {
//   try {
//     const { date, type, branch, author, text } = req.body;

//     let pdfName = null;

//     if (req.file) {
//       const ext = path.extname(req.file.originalname).toLowerCase();

//       const uniquePdfName = randomUUID() + ".pdf"; // ✅ unique pdf
//       const finalPdfPath = path.join(pdfDir, uniquePdfName);

//       // PDF → save directly
//       if (ext === ".pdf") {
//         fs.renameSync(req.file.path, finalPdfPath);
//       }
//       // Image → convert to pdf
//       else {
//         await imageToPdf(req.file.path, finalPdfPath);
//         fs.unlinkSync(req.file.path);
//       }

//       pdfName = uniquePdfName;
//     }

//     res.json({
//       success: true,
//       message: "Notice saved ✅",
//       notice: {
//         id: randomUUID(),
//         date,
//         type,
//         branch,
//         author,
//         text,
//         pdf: pdfName ? `/pdfs/${pdfName}` : null,
//       },
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ success: false });
//   }
// });

// /* ===== HEALTH CHECK ===== */
// app.get("/api/health", (_, res) => {
//   res.send("Server running ✅");
// });

// /* ================= START ================= */
// app.listen(PORT, () => {
//   console.log(`Server running on http://localhost:${PORT}`);
// });


// ANOTHER ===============================


const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");
const sharp = require("sharp");
const { randomUUID } = require("crypto");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 5000;

const pdfDir = path.join(__dirname, "pdfs");
const imgDir = path.join(__dirname, "imgs");

if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir);
if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir);

app.use("/pdfs", express.static(pdfDir));
app.use("/imgs", express.static(imgDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, imgDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, randomUUID() + ext);
  },
});

const upload = multer({ storage });

const imageToPdf = async (imgPath, pdfPath) => {
  return new Promise(async (resolve) => {
    const meta = await sharp(imgPath).metadata();

    const doc = new PDFDocument({
      size: [meta.width, meta.height],
      margin: 0,
    });

    const stream = fs.createWriteStream(pdfPath);
    doc.pipe(stream);

    doc.image(imgPath, 0, 0);
    doc.end();

    stream.on("finish", resolve);
  });
};

app.post("/api/notices", upload.single("file"), async (req, res) => {
  try {
    const { date, type, className, author, text } = req.body;

    let pdfPath = "";

    if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const pdfName = randomUUID() + ".pdf";
      const finalPdfPath = path.join(pdfDir, pdfName);

      if (ext === ".pdf") {
        fs.renameSync(req.file.path, finalPdfPath);
      } else {
        await imageToPdf(req.file.path, finalPdfPath);
        fs.unlinkSync(req.file.path);
      }

      pdfPath = `/pdfs/${pdfName}`;
    }

    res.json({
      success: true,
      message: "Notice saved ✅",
      pdf: pdfPath,
      notice: {
        id: randomUUID(),
        date,
        type,
        class: className,
        whosent: author,
        description: text,
        pdf: pdfPath || null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});


app.post("/api/upload-image", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();

    const allowed = [".jpg", ".jpeg", ".png", ".webp"];

    // ❌ block pdf
    if (!allowed.includes(ext)) {
      fs.unlinkSync(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Only images allowed ❌",
      });
    }

    const imgPath = `/imgs/${path.basename(req.file.path)}`;

    res.json({
      success: true,
      message: "Image uploaded ✅",
      img: imgPath,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

app.get("/api/health", (_, res) => {
  res.send("Server running ✅");
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
