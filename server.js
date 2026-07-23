const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));

const rooms = new Map();
const MAX_PLAYERS = 5;
const QUESTION_TIME = 15;

const questions = [
  { q: "ما هو الكوكب المعروف بالكوكب الأحمر؟", a: ["الأرض", "المريخ", "المشتري", "الزهرة", "زحل"], correct: 1 },
  { q: "كم عدد أضلاع المربع؟", a: ["3", "4", "5", "6", "8"], correct: 1 },
  { q: "ما عاصمة مصر؟", a: ["الإسكندرية", "الأقصر", "القاهرة", "أسوان", "الجيزة"], correct: 2 },
  { q: "ما أكبر محيط على الأرض؟", a: ["الأطلسي", "الهندي", "القطبي", "الهادئ", "المتوسط"], correct: 3 },
  { q: "كم يساوي 7 × 8؟", a: ["48", "54", "56", "64", "72"], correct: 2 },
  { q: "أي حيوان يُعرف بأنه ملك الغابة؟", a: ["النمر", "الفيل", "الأسد", "الدب", "الذئب"], correct: 2 },
  { q: "ما الغاز الذي نتنفسه للبقاء على قيد الحياة؟", a: ["الهيدروجين", "الأكسجين", "الهيليوم", "النيتروجين", "ثاني أكسيد الكربون"], correct: 1 },
  { q: "كم عدد أيام الأسبوع؟", a: ["5", "6", "7", "8", "10"], correct: 2 },
  { q: "ما أسرع حيوان بري؟", a: ["الفهد", "الحصان", "الأسد", "الغزال", "النمر"], correct: 0 },
  { q: "أي لون ينتج من خلط الأزرق والأصفر؟", a: ["الأحمر", "البنفسجي", "البرتقالي", "الأخضر", "الوردي"], correct: 3 },
  { q: "ما عاصمة الأردن؟", a: ["عمان","دمشق","بيروت","بغداد","الرياض"], correct: 0, category: "جغرافيا" },
  { q: "كم يساوي 8 × 7؟", a: ["54","56","58","64","49"], correct: 1, category: "رياضيات" },
  { q: "ما أكبر قارة في العالم؟", a: ["أفريقيا","آسيا","أوروبا","أستراليا","أمريكا"], correct: 1, category: "جغرافيا" },
  { q: "أي عضو يضخ الدم في الجسم؟", a: ["الرئة","القلب","الكبد","المعدة","الدماغ"], correct: 1, category: "علوم" },
  { q: "ما عاصمة اليابان؟", a: ["بكين","سيول","طوكيو","بانكوك","نيودلهي"], correct: 2, category: "جغرافيا" },
  { q: "كم عدد الكواكب في المجموعة الشمسية؟", a: ["7","8","9","10","12"], correct: 1, category: "علوم" },
  { q: "ما الحيوان المعروف بسفينة الصحراء؟", a: ["الفيل","الجمل","الحصان","الأسد","النمر"], correct: 1, category: "معلومات عامة" },
  { q: "كم يساوي 15 + 27؟", a: ["40","41","42","43","44"], correct: 2, category: "رياضيات" },
  { q: "ما عاصمة إيطاليا؟", a: ["روما","ميلانو","باريس","أثينا","مدريد"], correct: 0, category: "جغرافيا" },
  { q: "ما الكوكب الأقرب إلى الشمس؟", a: ["الأرض","الزهرة","عطارد","المريخ","المشتري"], correct: 2, category: "علوم" },
  { q: "ما عكس كلمة سريع؟", a: ["بطيء","قوي","كبير","ذكي","طويل"], correct: 0, category: "لغة" },
  { q: "كم عدد ألوان قوس قزح؟", a: ["5","6","7","8","9"], correct: 2, category: "معلومات عامة" },
  { q: "ما أكبر حيوان على الأرض؟", a: ["الفيل","الحوت الأزرق","الزرافة","القرش","وحيد القرن"], correct: 1, category: "علوم" },
  { q: "ما عاصمة فرنسا؟", a: ["لندن","روما","باريس","برلين","مدريد"], correct: 2, category: "جغرافيا" },
  { q: "كم يساوي 9 × 9؟", a: ["72","81","90","99","108"], correct: 1, category: "رياضيات" },
  { q: "ما الغاز الذي تمتصه النباتات؟", a: ["الأكسجين","الهيدروجين","ثاني أكسيد الكربون","الهيليوم","النيتروجين"], correct: 2, category: "علوم" },
  { q: "ما عاصمة السعودية؟", a: ["الرياض","جدة","مكة","الدمام","المدينة"], correct: 0, category: "جغرافيا" },
  { q: "كم عدد شهور السنة؟", a: ["10","11","12","13","14"], correct: 2, category: "معلومات عامة" },
  { q: "ما اللغة الرسمية في البرازيل؟", a: ["الإسبانية","البرتغالية","الإنجليزية","الفرنسية","الإيطالية"], correct: 1, category: "جغرافيا" },
  { q: "ما اسم صغير الأسد؟", a: ["جرو","شبل","مهر","عجل","حمل"], correct: 1, category: "لغة" },
  { q: "كم يساوي 100 ÷ 10؟", a: ["5","10","15","20","25"], correct: 1, category: "رياضيات" },
  { q: "ما الكوكب المعروف بحلقاته؟", a: ["المريخ","زحل","الأرض","الزهرة","عطارد"], correct: 1, category: "علوم" },
  { q: "كم عدد أرجل العنكبوت؟", a: ["6","8","10","12","4"], correct: 1, category: "علوم" },
  { q: "ما عاصمة المغرب؟", a: ["الرباط","مراكش","فاس","طنجة","الدار البيضاء"], correct: 0, category: "جغرافيا" },
  { q: "ما أكبر صحراء حارة؟", a: ["جوبي","الصحراء الكبرى","الربع الخالي","كالاهاري","أتاكاما"], correct: 1, category: "جغرافيا" },
  { q: "كم يساوي 12 × 5؟", a: ["50","55","60","65","70"], correct: 2, category: "رياضيات" },
  { q: "أي حاسة نستخدمها للرؤية؟", a: ["السمع","الشم","البصر","اللمس","التذوق"], correct: 2, category: "علوم" },
  { q: "ما عاصمة ألمانيا؟", a: ["برلين","ميونخ","روما","فيينا","أمستردام"], correct: 0, category: "جغرافيا" },
  { q: "عند أي درجة مئوية يتجمد الماء؟", a: ["0","10","32","50","100"], correct: 0, category: "علوم" },
  { q: "ما أسرع حيوان بري؟", a: ["الأسد","الفهد","النمر","الحصان","الغزال"], correct: 1, category: "علوم" },
  { q: "ما عاصمة الصين؟", a: ["شنغهاي","بكين","طوكيو","سيول","هونغ كونغ"], correct: 1, category: "جغرافيا" },
  { q: "كم يساوي 64 ÷ 8؟", a: ["6","7","8","9","10"], correct: 2, category: "رياضيات" },
  { q: "ما الجهاز المسؤول عن التفكير؟", a: ["القلب","الدماغ","الرئة","المعدة","الكبد"], correct: 1, category: "علوم" },
  { q: "ما أكبر كوكب؟", a: ["الأرض","زحل","المشتري","نبتون","المريخ"], correct: 2, category: "علوم" },
  { q: "كم يساوي نصف 100؟", a: ["25","40","50","60","75"], correct: 2, category: "رياضيات" },
  { q: "ما البحر الذي يفصل أفريقيا عن أوروبا؟", a: ["الأحمر","المتوسط","العربي","الأسود","قزوين"], correct: 1, category: "جغرافيا" },
  { q: "ما عاصمة الإمارات؟", a: ["دبي","أبوظبي","الشارقة","العين","الفجيرة"], correct: 1, category: "جغرافيا" },
  { q: "ما اسم العملية التي تصنع بها النباتات غذاءها؟", a: ["التنفس","البناء الضوئي","الهضم","التبخر","التجمد"], correct: 1, category: "علوم" },
  { q: "كم يساوي 14 × 3؟", a: ["36","40","42","44","48"], correct: 2, category: "رياضيات" },
  { q: "ما عاصمة إسبانيا؟", a: ["برشلونة","مدريد","إشبيلية","فالنسيا","روما"], correct: 1, category: "جغرافيا" },
  { q: "ما الأداة التي تقيس درجة الحرارة؟", a: ["المسطرة","الميزان","الترمومتر","البوصلة","الساعة"], correct: 2, category: "علوم" },
  { q: "ما عكس كلمة قديم؟", a: ["كبير","جديد","صغير","طويل","سريع"], correct: 1, category: "لغة" },
  { q: "ما اسم صوت الأسد؟", a: ["نباح","مواء","زئير","صهيل","نهيق"], correct: 2, category: "لغة" },
  { q: "كم يساوي 144 ÷ 12؟", a: ["10","11","12","13","14"], correct: 2, category: "رياضيات" },
  { q: "ما عاصمة العراق؟", a: ["البصرة","بغداد","الموصل","أربيل","النجف"], correct: 1, category: "جغرافيا" },
  { q: "ما أكبر عضو في جسم الإنسان؟", a: ["القلب","الجلد","الدماغ","الكبد","الرئة"], correct: 1, category: "علوم" },
  { q: "كم يساوي 25 × 4؟", a: ["50","75","100","125","150"], correct: 2, category: "رياضيات" },
  { q: "ما اسم الخط الذي يقسم الأرض إلى شمال وجنوب؟", a: ["خط الاستواء","جرينتش","مدار السرطان","مدار الجدي","خط التاريخ"], correct: 0, category: "جغرافيا" },
  { q: "ما عاصمة ليبيا؟", a: ["طرابلس","بنغازي","مصراتة","سبها","درنة"], correct: 0, category: "جغرافيا" },
  { q: "ما البرنامج المستخدم لتصفح المواقع؟", a: ["المتصفح","الحاسبة","المفكرة","المعرض","الآلة الحاسبة"], correct: 0, category: "تقنية" },
  { q: "ما الحيوان الذي يصدر صوت المواء؟", a: ["الكلب","القطة","الأسد","البقرة","الحصان"], correct: 1, category: "معلومات عامة" },
  { q: "كم يساوي 200 - 75؟", a: ["115","120","125","130","135"], correct: 2, category: "رياضيات" },
  { q: "ما مصدر الضوء الطبيعي الرئيسي للأرض؟", a: ["القمر","الشمس","النار","المصباح","النجوم"], correct: 1, category: "علوم" },
  { q: "ما عاصمة قطر؟", a: ["الدوحة","الريان","الخور","الوكرة","الشحانية"], correct: 0, category: "جغرافيا" },
  { q: "ما اسم صغير الكلب؟", a: ["شبل","جرو","مهر","عجل","حمل"], correct: 1, category: "لغة" },
  { q: "كم يساوي 16 × 4؟", a: ["48","56","64","72","80"], correct: 2, category: "رياضيات" },
  { q: "ما اسم الجهاز الذي يطبع الأوراق؟", a: ["الطابعة","الشاشة","الراوتر","الكاميرا","السماعة"], correct: 0, category: "تقنية" },
  { q: "ما عاصمة تونس؟", a: ["تونس","صفاقس","سوسة","بنزرت","قابس"], correct: 0, category: "جغرافيا" },
  { q: "ما الحيوان الذي ينتج العسل؟", a: ["النحلة","الفراشة","النملة","العنكبوت","الذبابة"], correct: 0, category: "علوم" },
  { q: "كم يساوي 72 ÷ 9؟", a: ["6","7","8","9","10"], correct: 2, category: "رياضيات" },
  { q: "ما عاصمة سوريا؟", a: ["حلب","دمشق","حمص","اللاذقية","حماة"], correct: 1, category: "جغرافيا" },
  { q: "ما اسم الجهاز الذي يخزن الطاقة للهاتف؟", a: ["البطارية","الشاشة","الكاميرا","السماعة","الراوتر"], correct: 0, category: "تقنية" },
  { q: "كم يساوي 11 × 11؟", a: ["111","121","131","101","99"], correct: 1, category: "رياضيات" },
  { q: "ما عاصمة الكويت؟", a: ["الكويت","حولي","الفروانية","الجهراء","الأحمدي"], correct: 0, category: "جغرافيا" },
  { q: "ما اسم العملية التي يتحول فيها الماء إلى بخار؟", a: ["التجمد","التبخر","التكثف","الانصهار","الترسيب"], correct: 1, category: "علوم" },
  { q: "ما عاصمة عُمان؟", a: ["مسقط","صلالة","صحار","نزوى","صور"], correct: 0, category: "جغرافيا" },
  { q: "كم يساوي 18 + 24؟", a: ["40","42","44","46","48"], correct: 1, category: "رياضيات" },
  { q: "ما اسم القارة الأصغر؟", a: ["أفريقيا","أوروبا","أستراليا","آسيا","أمريكا"], correct: 2, category: "جغرافيا" },
  { q: "ما الحيوان الذي يعيش في الماء ويتنفس بالخياشيم؟", a: ["القط","السمك","الحصان","الأرنب","الأسد"], correct: 1, category: "علوم" },
  { q: "ما اسم الجهاز الذي يلتقط الصور؟", a: ["الكاميرا","السماعة","الطابعة","الراوتر","لوحة المفاتيح"], correct: 0, category: "تقنية" },
  { q: "كم يساوي 7²؟", a: ["42","49","56","64","77"], correct: 1, category: "رياضيات" },
  { q: "ما عاصمة كندا؟", a: ["تورنتو","أوتاوا","فانكوفر","مونتريال","كيبيك"], correct: 1, category: "جغرافيا" },
  { q: "ما لون الموز الناضج غالبًا؟", a: ["أزرق","أخضر","أصفر","بنفسجي","أسود"], correct: 2, category: "معلومات عامة" },
  { q: "كم عدد فصول السنة؟", a: ["2","3","4","5","6"], correct: 2, category: "معلومات عامة" },
  { q: "ما عاصمة الهند؟", a: ["مومباي","نيودلهي","بنغالور","كلكتا","حيدر آباد"], correct: 1, category: "جغرافيا" },
  { q: "ما اسم الجهاز الذي يعرض الصور في الكمبيوتر؟", a: ["الشاشة","الفأرة","لوحة المفاتيح","الطابعة","الميكروفون"], correct: 0, category: "تقنية" },
  { q: "كم يساوي 13 + 14؟", a: ["25","26","27","28","29"], correct: 2, category: "رياضيات" },
  { q: "ما الحيوان الذي له خرطوم طويل؟", a: ["الزرافة","الفيل","وحيد القرن","الجمل","الحصان"], correct: 1, category: "علوم" },
  { q: "ما عاصمة أستراليا؟", a: ["سيدني","ملبورن","كانبيرا","بيرث","أديلايد"], correct: 2, category: "جغرافيا" },
  { q: "ما الجهاز الذي نستخدمه للاتصال بالإنترنت لاسلكيًا؟", a: ["الراوتر","الثلاجة","المصباح","الفرن","المروحة"], correct: 0, category: "تقنية" },
  { q: "ما عاصمة روسيا؟", a: ["موسكو","سانت بطرسبرغ","كييف","وارسو","مينسك"], correct: 0, category: "جغرافيا" },
  { q: "ما اللغة التي تعمل بها تفاعلات صفحات الويب؟", a: ["JavaScript","Excel","Photoshop","Word","PowerPoint"], correct: 0, category: "تقنية" },
  { q: "كم يساوي 3 × 12؟", a: ["24","30","36","42","48"], correct: 2, category: "رياضيات" },
  { q: "ما عاصمة لبنان؟", a: ["بيروت","طرابلس","صيدا","صور","زحلة"], correct: 0, category: "جغرافيا" },
  { q: "ما عاصمة الجزائر؟", a: ["وهران","الجزائر","قسنطينة","عنابة","سطيف"], correct: 1, category: "جغرافيا" },
  { q: "ما اسم المكان الذي تحفظ فيه الملفات على الإنترنت؟", a: ["التخزين السحابي","المطبخ","الطابعة","البطارية","الكاميرا"], correct: 0, category: "تقنية" },
  { q: "كم يساوي 99 + 1؟", a: ["90","99","100","101","110"], correct: 2, category: "رياضيات" },
  { q: "ما عاصمة فلسطين؟", a: ["القدس","غزة","رام الله","نابلس","الخليل"], correct: 0, category: "جغرافيا" },
  { q: "ما الجهاز الذي يحول الصوت إلى إشارة؟", a: ["الميكروفون","الشاشة","الطابعة","الراوتر","الكاميرا"], correct: 0, category: "تقنية" },
  { q: "ما عاصمة السودان؟", a: ["الخرطوم","جوبا","مدني","بورتسودان","الأبيض"], correct: 0, category: "جغرافيا" },
  { q: "كم يساوي 6 × 8؟", a: ["42","48","54","56","64"], correct: 1, category: "رياضيات" },
  { q: "ما اسم النجم الذي تدور حوله الأرض؟", a: ["القمر","الشمس","المريخ","زحل","النجم القطبي"], correct: 1, category: "علوم" },
  { q: "ما عاصمة اليونان؟", a: ["أثينا","روما","مدريد","لندن","برلين"], correct: 0, category: "جغرافيا" },
  { q: "كم يساوي 5²؟", a: ["10","15","20","25","30"], correct: 3, category: "رياضيات" },
  { q: "ما عاصمة تركيا؟", a: ["إسطنبول","أنقرة","إزمير","بورصة","أنطاليا"], correct: 1, category: "جغرافيا" },
  { q: "ما جمع كلمة كتاب؟", a: ["كاتب","كتب","كتابات","مكتبة","كتابان"], correct: 1, category: "لغة" },
  { q: "ما الكوكب الذي نعيش عليه؟", a: ["المريخ","الأرض","الزهرة","المشتري","زحل"], correct: 1, category: "علوم" },
  { q: "ما المعدن المستخدم بكثرة في الأسلاك الكهربائية؟", a: ["النحاس","الذهب","الفضة","الحديد","الرصاص"], correct: 0, category: "علوم" }
];

function makeCode() {
  let code;
  do {
    code = Math.random().toString(36).slice(2, 7).toUpperCase();
  } while (rooms.has(code));
  return code;
}

function publicRoom(room) {
  return {
    code: room.code,
    players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, score: p.score })),
    started: room.started
  };
}

function broadcastRoom(room) {
  io.to(room.code).emit("room:update", publicRoom(room));
}

function startRound(room) {
  if (room.questionIndex >= room.roundQuestions) {
    finishGame(room);
    return;
  }

  room.currentAnswerers = new Set();
  room.startedAt = Date.now();
  const baseQuestion = questions[room.questionOrder[room.questionIndex]];
  const shuffled = baseQuestion.a.map((answer, index) => ({ answer, index }))
    .sort(() => Math.random() - 0.5);
  const question = {
    q: baseQuestion.q,
    category: baseQuestion.category,
    a: shuffled.map(x => x.answer),
    correct: shuffled.findIndex(x => x.index === baseQuestion.correct)
  };
  room.currentQuestion = question;

  io.to(room.code).emit("game:question", {
    index: room.questionIndex,
    total: room.roundQuestions,
    question: question.q,
    category: question.category,
    answers: question.a,
    duration: QUESTION_TIME
  });

  clearTimeout(room.timer);
  room.timer = setTimeout(() => {
    io.to(room.code).emit("game:timeout");
    room.questionIndex++;
    setTimeout(() => startRound(room), 1200);
  }, QUESTION_TIME * 1000);
}

function finishGame(room) {
  room.started = false;
  clearTimeout(room.timer);

  const leaderboard = [...room.players.values()]
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ name: p.name, score: p.score, rank: i + 1 }));

  io.to(room.code).emit("game:finished", { leaderboard });
}

io.on("connection", socket => {
  socket.on("room:create", ({ name }, cb) => {
    name = String(name || "Player").trim().slice(0, 18);
    const code = makeCode();

    const room = {
      code,
      host: socket.id,
      players: new Map(),
      started: false,
      questionIndex: 0,
      currentAnswerers: new Set(),
      timer: null
    };

    room.players.set(socket.id, { id: socket.id, name, score: 0 });
    rooms.set(code, room);
    socket.join(code);
    socket.data.room = code;

    cb({ ok: true, code });
    broadcastRoom(room);
  });

  socket.on("room:join", ({ code, name }, cb) => {
    code = String(code || "").trim().toUpperCase();
    name = String(name || "Player").trim().slice(0, 18);
    const room = rooms.get(code);

    if (!room) return cb({ ok: false, error: "الغرفة غير موجودة." });
    if (room.started) return cb({ ok: false, error: "اللعبة بدأت بالفعل." });
    if (room.players.size >= MAX_PLAYERS) return cb({ ok: false, error: "الغرفة ممتلئة." });

    room.players.set(socket.id, { id: socket.id, name, score: 0 });
    socket.join(code);
    socket.data.room = code;

    cb({ ok: true, code });
    broadcastRoom(room);
  });

  socket.on("room:setQuestionCount", ({ code, count }) => {
  const room = rooms.get(code);
  if (!room) return;
  if (room.host !== socket.id) return;
  const allowed = [5, 10, 15, 20, 30, 50];
  const n = Number(count);
  if (!allowed.includes(n)) return;
  room.selectedQuestionCount = Math.min(n, questions.length);
  io.to(code).emit("room:questionCount", { count: room.selectedQuestionCount });
});

socket.on("game:start", () => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room || room.host !== socket.id || room.started) return;
    if (room.players.size < 1) return;

    room.started = true;
    room.questionIndex = 0;
    room.questionOrder = [...Array(questions.length).keys()].sort(() => Math.random() - 0.5);
    room.roundQuestions = Math.min(room.selectedQuestionCount || 20, questions.length);
    for (const p of room.players.values()) p.score = 0;

    io.to(code).emit("game:started");
    startRound(room);
  });

  socket.on("game:answer", ({ answer }) => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room || !room.started) return;
    if (room.currentAnswerers.has(socket.id)) return;

    const player = room.players.get(socket.id);
    const question = room.currentQuestion;
    if (!player || !question) return;

    room.currentAnswerers.add(socket.id);
    const elapsed = (Date.now() - room.startedAt) / 1000;
    const correct = Number(answer) === question.correct;

    if (correct) {
      player.score += Math.max(10, Math.round(100 - elapsed * 5));
    }

    socket.emit("game:result", { correct, correctAnswer: question.correct, score: player.score });

    const allAnswered = room.currentAnswerers.size >= room.players.size;
    if (allAnswered) {
      clearTimeout(room.timer);
      setTimeout(() => {
        room.questionIndex++;
        startRound(room);
      }, 1000);
    }
  });

  socket.on("disconnect", () => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room) return;

    room.players.delete(socket.id);
    room.currentAnswerers.delete(socket.id);

    if (room.players.size === 0) {
      clearTimeout(room.timer);
      rooms.delete(code);
      return;
    }

    if (room.host === socket.id) {
      room.host = room.players.keys().next().value;
    }

    broadcastRoom(room);
  });
});

server.listen(PORT, () => {
  console.log(`Puzzle Battle running at http://localhost:${PORT}`);
});