import { ChatUI } from "./ui.js";
import { getServicesForSector, inferServicesFromText, validateLeadField } from "./handler.js";
import { CONTACT_CONFIG } from "./contact-config.js";

class ChatFlow {
  constructor() {
    this.totalSteps = 5;
    this.inactivityMs = 45000;
    this.inactivityTimer = null;
    this.pendingLeadField = null;
    this.state = this.getInitialState();

    this.ui = new ChatUI({
      onSend: (message) => this.handleTextInput(message),
      onQuickReply: (reply) => this.handleQuickReply(reply),
      onRestart: () => this.restart(),
      onToggle: (isOpen) => this.handleToggle(isOpen)
    });

    this.ui.setInputEnabled(false);
  }

  getInitialState() {
    return {
      currentStep: "greeting",
      sector: null,
      lead: {
        name: "",
        email: "",
        phone: ""
      },
      querySummary: "",
      expectingOtherDetails: false,
      expectingTextIntent: false
    };
  }

  handleToggle(isOpen) {
    if (!isOpen) return;

    if (!this.hasStarted) {
      this.hasStarted = true;
      this.startConversation();
      return;
    }

    this.bumpInactivityTimer();
  }

  async startConversation() {
    this.ui.clearMessages();
    this.ui.setError("");
    this.ui.setInputEnabled(true);
    this.ui.setHint("Choose one of the options to begin.");
    this.ui.setStep(1, this.totalSteps);

    await this.botSpeak("Hi 👋 Welcome to our team. How can I help you today?");
    this.ui.renderQuickReplies(["Explore services", "Build a product", "AI solutions", "Just browsing"]);
    this.bumpInactivityTimer();
  }

  async handleQuickReply(reply) {
    this.bumpInactivityTimer();
    this.ui.clearQuickReplies();
    this.ui.addMessage(reply, "user");
    this.ui.setError("");

    if (reply === "Restart chat") {
      this.restart();
      return;
    }

    if (this.state.currentStep === "greeting") {
      await this.askSector();
      return;
    }

    if (this.state.currentStep === "sector") {
      await this.handleSectorSelection(reply);
      return;
    }

    if (this.state.currentStep === "service") {
      await this.handleServiceObjective(reply);
      return;
    }
  }

  async handleTextInput(text) {
    this.bumpInactivityTimer();
    this.ui.addMessage(text, "user");
    this.ui.setError("");

    const lower = text.toLowerCase();
    if (["hi", "hello", "hey"].includes(lower.trim())) {
      await this.startConversation();
      return;
    }

    if (this.state.currentStep === "sector" && this.state.expectingOtherDetails) {
      this.state.expectingOtherDetails = false;
      this.state.querySummary = text.trim();
      const inferred = inferServicesFromText(text);

      if (inferred.length) {
        await this.botSpeak(`Based on your requirement, we recommend: ${inferred.join(", ")}.`);
      }

      await this.askServiceGoal();
      return;
    }

    if (this.state.currentStep === "service" && this.state.expectingTextIntent) {
      if (!this.state.querySummary) {
        this.state.querySummary = text.trim();
      }
      const inferred = inferServicesFromText(text);
      if (inferred.length) {
        await this.botSpeak(`Based on your requirement, we recommend: ${inferred.join(", ")}.`);
      } else {
        await this.botSpeak("Thanks. We can tailor a web, mobile, UI/UX, or AI plan around this.");
      }
      await this.startLeadCapture();
      return;
    }

    if (this.state.currentStep === "lead" && this.pendingLeadField) {
      await this.captureLeadField(text);
      return;
    }

    const inferred = inferServicesFromText(text);
    if (inferred.length) {
      await this.botSpeak(`Based on your requirement, we recommend: ${inferred.join(", ")}.`);
      if (this.state.currentStep === "greeting") {
        await this.askSector();
      }
      return;
    }

    await this.botSpeak("Please choose an option so I can guide you better.");
    this.offerCurrentStepActions();
  }

  async askSector() {
    this.state.currentStep = "sector";
    this.ui.setStep(2, this.totalSteps);
    this.ui.setHint("Select your sector.");

    await this.botSpeak("Great — which sector are you from?");
    this.ui.renderQuickReplies(["Finance / Banking", "Healthcare", "E-commerce", "Education", "Other"]);
  }

  async handleSectorSelection(sector) {
    this.state.sector = sector;

    if (sector === "Other") {
      this.state.expectingOtherDetails = true;
      this.ui.setHint("Type your business or requirement.");
      await this.botSpeak("Please describe your business or requirement");
      return;
    }

    this.state.currentStep = "service";
    this.ui.setStep(3, this.totalSteps);

    const suggestions = getServicesForSector(sector);
    await this.botSpeak(`For ${sector}, we usually recommend: ${suggestions.join(", ")}.`);
    await this.askServiceGoal();
  }

  async askServiceGoal() {
    this.state.currentStep = "service";
    this.state.expectingTextIntent = true;
    this.ui.setStep(3, this.totalSteps);
    this.ui.setHint("Select a goal or type details.");

    await this.botSpeak("What are you looking to do?");
    this.ui.renderQuickReplies(["Build new product", "Improve existing system", "Add AI features"]);
  }

  async handleServiceObjective(objective) {
    this.state.expectingTextIntent = false;
    this.state.querySummary = objective;

    if (objective.toLowerCase().includes("ai")) {
      await this.botSpeak("Great choice. We can add AI copilots, recommendations, and workflow automation.");
    } else if (objective.toLowerCase().includes("build")) {
      await this.botSpeak("Perfect. We can take this from idea to launch across web, mobile, and UX.");
    } else {
      await this.botSpeak("Excellent. We can modernize your architecture, UI, and release flow with low disruption.");
    }

    await this.startLeadCapture();
  }

  async startLeadCapture() {
    this.state.currentStep = "lead";
    this.ui.setStep(4, this.totalSteps);
    this.ui.setHint("Please share your details.");

    await this.botSpeak("I can connect you with our team.");
    await this.botSpeak("What is your name?");
    this.pendingLeadField = "Name";
  }

  async captureLeadField(value) {
    const result = validateLeadField(this.pendingLeadField, value);
    if (!result.valid) {
      this.ui.setError(result.error);
      return;
    }

    this.ui.setError("");

    if (this.pendingLeadField === "Name") {
      this.state.lead.name = result.value;
      this.pendingLeadField = "Email";
      await this.botSpeak("Thanks. Please share your email.");
      return;
    }

    if (this.pendingLeadField === "Email") {
      this.state.lead.email = result.value;
      this.pendingLeadField = "Phone";
      await this.botSpeak("Great. Please share your phone number.");
      return;
    }

    if (this.pendingLeadField === "Phone") {
      this.state.lead.phone = result.value;
      this.pendingLeadField = null;
      await this.completeLeadFlow();
    }
  }

  async completeLeadFlow() {
    this.ui.setStep(5, this.totalSteps);
    this.ui.setHint("Conversation complete. You can restart anytime.");

    const payload = {
      ...this.state.lead,
      sector: this.state.sector || "Not selected",
      querySummary: this.state.querySummary || "No summary captured",
      source: "website-chat-widget",
      createdAt: new Date().toISOString()
    };

    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Lead API response was not successful");
    } catch (_error) {
      // Frontend still succeeds even if backend is not configured.
    }

    await this.botSpeak("Thanks! Our team will reach out shortly.");
    this.ui.addHTMLMessage(
      `Reach us directly at <a href="mailto:${CONTACT_CONFIG.email}">${CONTACT_CONFIG.email}</a> or <a href="tel:${CONTACT_CONFIG.phoneLink}">${CONTACT_CONFIG.phoneDisplay}</a>.`
    );
    this.ui.renderQuickReplies(["Restart chat"]);
  }

  offerCurrentStepActions() {
    if (this.state.currentStep === "greeting") {
      this.ui.renderQuickReplies(["Explore services", "Build a product", "AI solutions", "Just browsing"]);
      return;
    }

    if (this.state.currentStep === "sector") {
      this.ui.renderQuickReplies(["Finance / Banking", "Healthcare", "E-commerce", "Education", "Other"]);
      return;
    }

    if (this.state.currentStep === "service") {
      this.ui.renderQuickReplies(["Build new product", "Improve existing system", "Add AI features"]);
    }
  }

  restart() {
    this.clearInactivityTimer();
    this.state = this.getInitialState();
    this.pendingLeadField = null;
    this.startConversation();
  }

  bumpInactivityTimer() {
    this.clearInactivityTimer();
    this.inactivityTimer = setTimeout(async () => {
      await this.botSpeak("Still there? I can help you choose the right service in one minute.");
      this.offerCurrentStepActions();
    }, this.inactivityMs);
  }

  clearInactivityTimer() {
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
  }

  async botSpeak(message) {
    this.ui.showTyping();
    await new Promise((resolve) => setTimeout(resolve, 550));
    this.ui.hideTyping();
    this.ui.addMessage(message, "bot");
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new ChatFlow();
});
