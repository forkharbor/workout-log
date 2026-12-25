(() => {
  // 予定管理と共通の祝日（内閣府 https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv、2026年10月28日取得）
  const holidays = {
    "2026-09-21": "敬老の日",
    "2026-09-22": "国民の休日",
    "2026-09-23": "秋分の日",
    "2026-10-12": "スポーツの日",
    "2026-11-03": "文化の日",
    "2026-11-23": "勤労感謝の日",
    "2027-01-01": "元日",
    "2027-01-11": "成人の日",
    "2027-02-11": "建国記念の日",
    "2027-02-23": "天皇誕生日",
    "2027-03-21": "春分の日",
    "2027-03-22": "振替休日",
    "2027-04-29": "昭和の日",
    "2027-05-03": "憲法記念日",
    "2027-05-04": "みどりの日",
    "2027-05-05": "こどもの日",
    "2027-07-19": "海の日",
    "2027-08-11": "山の日",
    "2027-09-20": "敬老の日",
    "2027-09-23": "秋分の日",
    "2027-10-11": "スポーツの日",
    "2027-11-03": "文化の日",
    "2027-11-23": "勤労感謝の日"
  };
  const panel = $("#picker");
  const days = $("#picker-days");
  const prev = $("#picker-prev");
  const todayButton = $("#picker-today");
  let active = null;
  let month;
  let hoverOnly = false;
  let timer;
  let anchorX;

  function position() {
    if (!active) return;
    const rect = active.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return close();
    const below = innerHeight - rect.bottom;
    const above = below < panel.scrollHeight + 18 && rect.top > below;
    const space = (above ? rect.top : below) - 14;
    const touch = matchMedia("(pointer: coarse)").matches;
    panel.style.maxHeight = `${touch ? innerHeight - 16 : space}px`;
    const top = above ? rect.top - panel.offsetHeight - 6 : rect.bottom + 6;
    const left = Math.max(rect.left, anchorX - panel.offsetWidth / 2);
    panel.style.top = `${Math.max(8, Math.min(top, innerHeight - panel.offsetHeight - 8))}px`;
    panel.style.left = `${Math.max(8, Math.min(left, innerWidth - panel.offsetWidth - 8))}px`;
  }

  function close(restoreFocus = false) {
    clearTimeout(timer);
    if (!active) return;
    if (restoreFocus) active.focus({preventScroll:true});
    active.setAttribute("aria-expanded", "false");
    active = null;
    panel.hidden = true;
  }

  function choose(value) {
    const input = active;
    close(true);
    if (value === input.value || value < input.min) return;
    input.value = value;
    input.dispatchEvent(new Event("input", {bubbles:true}));
    input.dispatchEvent(new Event("change", {bubbles:true}));
  }

  function draw(focusValue) {
    const year = month.getFullYear(), m = month.getMonth();
    const now = today();
    $("#picker-month").textContent = `${year}年 ${m + 1}月`;
    prev.disabled = dateValue(month) <= active.min;
    todayButton.disabled = now < active.min;
    days.replaceChildren();
    const last = new Date(year, m + 1, 0).getDate();
    for (let day = 1; day <= last; day++) {
      const date = new Date(year, m, day);
      const value = dateValue(date);
      const holiday = holidays[value];
      const button = document.createElement("button");
      button.type = "button";
      button.tabIndex = -1;
      button.dataset.date = value;
      button.disabled = value < active.min;
      button.textContent = day;
      button.setAttribute("aria-label", fmt.format(date) + (holiday ? " " + holiday : ""));
      button.setAttribute("aria-pressed", value === active.value);
      if (day === 1) button.style.gridColumnStart = date.getDay() + 1;
      if (value === now) button.setAttribute("aria-current", "date");
      if (holiday) button.title = holiday;
      if (holiday || date.getDay() === 0) button.className = "sun";
      else if (date.getDay() === 6) button.className = "sat";
      days.append(button);
    }
    const target = days.querySelector(`[data-date="${focusValue || active.value}"]`) || days.querySelector("button:enabled");
    target.tabIndex = 0;
    if (focusValue) target.focus();
  }

  function open(input, hover = false, x = 0) {
    clearTimeout(timer);
    if (input === active) {
      if (!hover) hoverOnly = false;
      return;
    }
    close();
    active = input;
    anchorX = x;
    hoverOnly = hover;
    input.setAttribute("aria-expanded", "true");
    const value = input.value >= input.min ? input.value : input.min;
    month = new Date(value + "T00:00:00");
    month.setDate(1);
    draw();
    panel.hidden = false;
    panel.scrollTop = 0;
    position();
  }

  prev.onclick = () => { month.setMonth(month.getMonth() - 1); draw(); };
  $("#picker-next").onclick = () => { month.setMonth(month.getMonth() + 1); draw(); };
  todayButton.onclick = () => choose(today());
  $("#picker-cancel").onclick = () => close(true);
  days.onclick = e => {
    if (e.target.dataset.date) choose(e.target.dataset.date);
  };
  days.onkeydown = e => {
    const step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7}[e.key];
    if (!step) return;
    e.preventDefault();
    const next = offsetDate(e.target.dataset.date, step);
    if (next < active.min) return;
    month = new Date(next + "T00:00:00");
    month.setDate(1);
    draw(next);
  };

  // Allow the pointer to cross the gap between the field and the calendar.
  function leave() {
    clearTimeout(timer);
    if (hoverOnly) timer = setTimeout(close, 240);
  }
  panel.onpointerenter = () => clearTimeout(timer);
  panel.onpointerleave = leave;
  panel.onpointerdown = () => { hoverOnly = false; };
  document.querySelectorAll(".record-date").forEach(label => {
    const input = label.querySelector("input");
    // Keep the date input as the form value without opening a second, native picker.
    input.readOnly = true;
    input.setAttribute("aria-haspopup", "dialog");
    input.setAttribute("aria-controls", "picker");
    input.setAttribute("aria-expanded", "false");
    // Closing the panel can uncover another date field under a stationary mouse.
    label.onpointermove = e => {
      if (e.pointerType !== "mouse" || (active && !hoverOnly)) return;
      clearTimeout(timer);
      if (active !== input) timer = setTimeout(() => open(input, true, e.clientX), 130);
    };
    label.onpointerleave = leave;
    label.onclick = e => {
      e.preventDefault();
      open(input, false, e.clientX);
      input.focus({preventScroll:true});
    };
    input.onfocus = () => {
      if (input !== active && input.matches(":focus-visible")) open(input);
    };
    input.onkeydown = e => {
      if (!["Enter", " ", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      open(input);
      days.querySelector('[tabindex="0"]').focus();
    };
  });

  function dismissOutside(e) {
    if (active && !active.closest("label").contains(e.target) && !panel.contains(e.target)) close();
  }
  document.addEventListener("pointerdown", dismissOutside);
  document.addEventListener("focusin", dismissOutside);
  document.addEventListener("keydown", e => {
    if (active && e.key === "Escape") {
      e.preventDefault();
      close(!hoverOnly);
    }
  });
  window.addEventListener("resize", position);
  window.addEventListener("scroll", position);
})();
