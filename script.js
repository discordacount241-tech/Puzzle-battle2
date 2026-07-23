const socket = io();

const $ = id => document.getElementById(id);
const screens = ["home","lobby","game","results"];
let state = { room:"", host:false, answered:false, timer:null };

function show(id){
  screens.forEach(s => $(s).classList.toggle("active", s === id));
}

function name(){
  return ($("nameInput").value.trim() || "Player").slice(0,18);
}

function msg(text){
  $("message").textContent = text || "";
}

$("showJoinBtn").onclick = () => $("joinBox").classList.toggle("hidden");

$("createBtn").onclick = () => {
  socket.emit("room:create", {name: name()}, res => {
    if(!res.ok) return msg(res.error);
    state.room = res.code;
    $("roomCode").textContent = res.code;
    show("lobby");
  });
};

$("joinBtn").onclick = () => {
  const code = $("codeInput").value.trim().toUpperCase();
  if(code.length !== 5) return msg("اكتب كود صحيح من 5 حروف.");
  socket.emit("room:join", {code, name:name()}, res => {
    if(!res.ok) return msg(res.error);
    state.room = res.code;
    $("roomCode").textContent = res.code;
    show("lobby");
  });
};

$("startBtn").onclick = () => socket.emit("game:start");

$("backBtn").onclick = () => location.reload();

socket.on("room:update", room => {
  $("roomCode").textContent = room.code;
  $("players").innerHTML = room.players.map((p,i) => `
    <div class="player">
      <div>${i === 0 ? "👑 " : "👤 "}${escapeHtml(p.name)}</div>
      <div class="score">${p.score} نقطة</div>
    </div>
  `).join("");
});

socket.on("game:started", () => show("game"));

socket.on("game:question", data => {
  state.answered = false;
  clearInterval(state.timer);
  $("progress").textContent = `السؤال ${data.index + 1} / ${data.total} • ${data.category || "منوع"}`;
  $("question").textContent = data.question;
  $("result").textContent = "";
  $("answers").innerHTML = data.answers.map((a,i) =>
    `<button class="answer" data-index="${i}">${String.fromCharCode(65+i)}. ${escapeHtml(a)}</button>`
  ).join("");

  document.querySelectorAll(".answer").forEach(btn => {
    btn.onclick = () => {
      if(state.answered) return;
      state.answered = true;
      document.querySelectorAll(".answer").forEach(b => b.disabled = true);
      socket.emit("game:answer", {answer:Number(btn.dataset.index)});
    };
  });

  let left = data.duration;
  $("timer").textContent = left;
  state.timer = setInterval(() => {
    left--;
    $("timer").textContent = Math.max(0,left);
    if(left <= 0) clearInterval(state.timer);
  },1000);
});

socket.on("game:result", data => {
  $("result").textContent = data.correct ? `✅ إجابة صحيحة! مجموعك: ${data.score}` : "❌ إجابة خاطئة!";
  $("result").style.color = data.correct ? "#5ee7b2" : "#ff7d9b";
});

socket.on("game:timeout", () => {
  $("result").textContent = "⏰ انتهى الوقت!";
  $("result").style.color = "#ffd166";
});

socket.on("game:finished", data => {
  clearInterval(state.timer);
  $("leaderboard").innerHTML = data.leaderboard.map((p,i) => `
    <div class="rank">
      <span>${i===0?"🥇":i===1?"🥈":i===2?"🥉":"#"+p.rank} ${escapeHtml(p.name)}</span>
      <strong>${p.score} نقطة</strong>
    </div>
  `).join("");
  show("results");
});

$("againBtn").onclick = () => show("lobby");

function escapeHtml(value){
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[c]));
}

// Question count selector for the host.
(function addQuestionCountSelector() {
  const mount = document.querySelector("#lobby") || document.querySelector("main") || document.body;
  if (!mount || document.querySelector("#questionCount")) return;
  const wrap = document.createElement("div");
  wrap.className = "question-count-picker";
  wrap.innerHTML = `
    <label for="questionCount"><strong>عدد الأسئلة:</strong></label>
    <select id="questionCount">
      <option value="5">5 أسئلة</option>
      <option value="10">10 أسئلة</option>
      <option value="15">15 سؤال</option>
      <option value="20" selected>20 سؤال</option>
      <option value="30">30 سؤال</option>
      <option value="50">50 سؤال</option>
    </select>
  `;
  mount.prepend(wrap);
  const select = wrap.querySelector("#questionCount");
  select.addEventListener("change", () => {
    const code = window.roomCode || (typeof roomCode !== "undefined" ? roomCode : null);
    if (code && typeof socket !== "undefined") {
      socket.emit("room:setQuestionCount", { code, count: Number(select.value) });
    }
  });
})();

if (typeof socket !== "undefined") {
  socket.on("room:questionCount", ({ count }) => {
    const select = document.querySelector("#questionCount");
    if (select) select.value = String(count);
  });
}
