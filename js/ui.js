export class ChatUI {
  constructor({ onSend, onQuickReply, onRestart, onToggle }) {
    this.onSend = onSend;
    this.onQuickReply = onQuickReply;
    this.onRestart = onRestart;
    this.onToggle = onToggle;
    this.typingNode = null;
    this.lastScrollY = window.scrollY || 0;
    this.chatHintInterval = null;
    this.render();
    this.bindEvents();
  }

  render() {
    const wrapper = document.createElement("div");
    wrapper.className = "chatbot-widget";
    wrapper.id = "chatbotWidget";

    wrapper.innerHTML = `
      <div class="chatbot-scroll-hint" id="chatbotScrollHint" aria-hidden="true">Chat with us</div>
      <button class="chatbot-toggle" id="chatbotToggle" aria-label="Open chat assistant" aria-expanded="false">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v7A2.5 2.5 0 0 1 17.5 15H9l-4.2 3.4A.5.5 0 0 1 4 18V5.5z" stroke="currentColor" stroke-width="1.5" fill="rgba(255,255,255,.2)"/>
        </svg>
      </button>
      <section class="chatbot-window" id="chatbotWindow" aria-label="Chat assistant">
        <header class="chatbot-header">
          <div>
            <h2 class="chatbot-title">Switha Assistant</h2>
            <p class="chatbot-step" id="chatbotStep">Step 1 of 5</p>
          </div>
          <div class="chatbot-actions">
            <button class="chatbot-icon-btn" id="chatbotRestart" type="button">Restart</button>
            <button class="chatbot-icon-btn" id="chatbotClose" type="button">Close</button>
          </div>
        </header>
        <div class="chatbot-body" id="chatbotBody" role="log" aria-live="polite"></div>
        <div class="chatbot-input-wrap">
          <div class="chatbot-input-row">
            <input class="chatbot-input" id="chatbotInput" type="text" placeholder="Type your message" maxlength="400" />
            <button class="chatbot-send" id="chatbotSend" type="button">Send</button>
          </div>
          <div class="chatbot-input-note" id="chatbotHint">Choose an option or type your message.</div>
          <div class="chatbot-error" id="chatbotError" aria-live="assertive"></div>
        </div>
      </section>
    `;

    document.body.appendChild(wrapper);

    this.els = {
      wrapper,
      toggle: wrapper.querySelector("#chatbotToggle"),
      window: wrapper.querySelector("#chatbotWindow"),
      close: wrapper.querySelector("#chatbotClose"),
      restart: wrapper.querySelector("#chatbotRestart"),
      body: wrapper.querySelector("#chatbotBody"),
      input: wrapper.querySelector("#chatbotInput"),
      send: wrapper.querySelector("#chatbotSend"),
      hint: wrapper.querySelector("#chatbotHint"),
      error: wrapper.querySelector("#chatbotError"),
      step: wrapper.querySelector("#chatbotStep"),
      scrollHint: wrapper.querySelector("#chatbotScrollHint")
    };
  }

  bindEvents() {
    this.els.toggle.addEventListener("click", () => this.toggleChat());
    this.els.close.addEventListener("click", () => this.toggleChat(false));
    this.els.restart.addEventListener("click", () => this.onRestart());

    this.els.send.addEventListener("click", () => this.submitInput());
    this.els.input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        this.submitInput();
      }
    });

    window.addEventListener("scroll", () => this.handleScroll(), { passive: true });
  }

  toggleChat(forceState) {
    const nextOpen = typeof forceState === "boolean" ? forceState : !this.els.wrapper.classList.contains("open");
    this.els.wrapper.classList.toggle("open", nextOpen);
    this.els.toggle.setAttribute("aria-expanded", String(nextOpen));

    if (nextOpen) {
      this.els.input.focus();
      this.stopScrollHintLoop();
      this.hideScrollHint();
    }

    this.onToggle(nextOpen);
  }

  handleScroll() {
    const currentY = window.scrollY || 0;
    const scrollingDown = currentY > this.lastScrollY;
    this.lastScrollY = currentY;

    if (!scrollingDown || this.els.wrapper.classList.contains("open")) return;
    this.startScrollHintLoop();
  }

  startScrollHintLoop() {
    if (this.chatHintInterval) return;
    this.showScrollHint();
    this.chatHintInterval = window.setInterval(() => {
      this.els.scrollHint.classList.toggle("visible");
    }, 2000);
  }

  stopScrollHintLoop() {
    if (!this.chatHintInterval) return;
    window.clearInterval(this.chatHintInterval);
    this.chatHintInterval = null;
  }

  showScrollHint() {
    this.els.scrollHint.classList.add("visible");
  }

  hideScrollHint() {
    this.els.scrollHint.classList.remove("visible");
  }

  submitInput() {
    const value = this.els.input.value.trim();
    if (!value) return;
    this.els.input.value = "";
    this.onSend(value);
  }

  setStep(step, total) {
    this.els.step.textContent = `Step ${step} of ${total}`;
  }

  setHint(text) {
    this.els.hint.textContent = text;
  }

  setError(text = "") {
    this.els.error.textContent = text;
  }

  setInputEnabled(enabled) {
    this.els.input.disabled = !enabled;
    this.els.send.disabled = !enabled;
    if (enabled) {
      this.els.input.focus();
    }
  }

  addMessage(content, sender = "bot") {
    const msg = document.createElement("div");
    msg.className = `msg ${sender}`;
    msg.textContent = content;
    this.els.body.appendChild(msg);
    this.scrollBottom();
  }

  addHTMLMessage(html, sender = "bot") {
    const msg = document.createElement("div");
    msg.className = `msg ${sender}`;
    msg.innerHTML = html;
    this.els.body.appendChild(msg);
    this.scrollBottom();
  }

  renderQuickReplies(options = []) {
    const existing = this.els.body.querySelector(".quick-replies");
    if (existing) existing.remove();

    if (!options.length) return;

    const wrap = document.createElement("div");
    wrap.className = "quick-replies";

    options.forEach((option) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-reply";
      btn.textContent = option;
      btn.addEventListener("click", () => this.onQuickReply(option));
      wrap.appendChild(btn);
    });

    this.els.body.appendChild(wrap);
    this.scrollBottom();
  }

  clearQuickReplies() {
    const existing = this.els.body.querySelector(".quick-replies");
    if (existing) existing.remove();
  }

  showTyping() {
    this.hideTyping();
    const node = document.createElement("div");
    node.className = "msg bot";
    node.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';
    this.typingNode = node;
    this.els.body.appendChild(node);
    this.scrollBottom();
  }

  hideTyping() {
    if (this.typingNode) {
      this.typingNode.remove();
      this.typingNode = null;
    }
  }

  scrollBottom() {
    this.els.body.scrollTo({ top: this.els.body.scrollHeight, behavior: "smooth" });
  }

  clearMessages() {
    this.els.body.innerHTML = "";
  }
}
