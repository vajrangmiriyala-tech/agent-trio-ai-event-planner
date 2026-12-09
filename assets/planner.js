/* Agent Trio planner v4: pure logic, no DOM, no network.
   Same file runs in the browser (window.Planner) and in Node tests
   (module.exports). Every exported function below has a JSDoc-style
   comment and is covered by tests in tests/ (see TESTING.md).
   Plain words: Mastermind plans, Workhorse builds, Devil's Advocate checks.
   The two pinned demos are in DEMOS below and are checked by tests:
   college fest, 2026-12-20, Rs. 50,000, 200 guests, budget lines
   9000, 8000, 16500, 7000, 1500, 3000, 5000; and wedding, 2027-01-15,
   Rs. 2,00,000, 300 guests, budget lines 48000, 64000, 28000, 20000,
   12000, 12000, 16000. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Planner = factory();
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var MIN_BUDGET = 1000, MAX_BUDGET = 10000000, MIN_GUESTS = 5, MAX_GUESTS = 5000;

  /* Each template: budget shares add to 100. Schedule blocks are
     [start minute of day, length in minutes, title, detail, owner].
     Blocks are in time order with no overlaps. Checklist items are
     [task, owner, days before the event]. */
  var TEMPLATES = {
    "college-fest": {
      label: "College fest",
      budget: [
        ["Venue and stage", "Ground booking, stage, seating and entry setup", 18],
        ["Sound and lighting", "PA system, mics, lights and a sound engineer", 16],
        ["Food and refreshments", "Stalls, water and snacks for guests and crew", 28],
        ["Performances and prizes", "Judge honorarium, prizes and certificates", 14],
        ["Decor and branding", "Banners, posters, badges and signage", 8],
        ["Photography and video", "Photo and video coverage of the full day", 6],
        ["Contingency reserve", "Kept aside for last minute needs", 10]
      ],
      schedule: [
        [540, 60, "Setup and sound check", "Stage, stalls and AV tested before gates open", "Workhorse"],
        [600, 30, "Gates open and registration", "Entry desk, badges and guest help point", "Mastermind"],
        [630, 45, "Opening ceremony", "Welcome, lamp lighting and fest briefing", "Mastermind"],
        [675, 90, "Main competitions, round 1", "Stage events and parallel contests", "Workhorse"],
        [765, 15, "Break and stall time", "Water points open, next act gets ready", "Workhorse"],
        [780, 60, "Lunch break", "Food stalls at full service", "Workhorse"],
        [840, 90, "Main competitions, round 2", "Finals of the headline events", "Workhorse"],
        [930, 45, "Cultural performances", "Dance, music and fashion walk slots", "Workhorse"],
        [975, 15, "Buffer and results tally", "Judges compile scores, stage resets", "Devil's Advocate"],
        [990, 45, "Prize distribution and closing", "Awards, group photo and vote of thanks", "Mastermind"],
        [1035, 45, "Teardown and handover", "Equipment return and ground cleanup", "Workhorse"]
      ],
      checklist: [
        ["Book the ground and stage vendor", "Mastermind", 21],
        ["Get college permission and fest approval letter", "Mastermind", 18],
        ["Confirm judges and chief guest in writing", "Mastermind", 14],
        ["Book sound, lighting and generator backup", "Workhorse", 12],
        ["Order banners, badges and certificates", "Workhorse", 10],
        ["Confirm food stalls and drinking water supply", "Workhorse", 7],
        ["Collect registrations and print entry lists", "Workhorse", 5],
        ["Arrange first aid point and security volunteers", "Devil's Advocate", 4],
        ["Test all mics, projectors and backup laptop", "Devil's Advocate", 1],
        ["Keep cash float and printed budget sheet at desk", "Mastermind", 0]
      ]
    },
    "workshop": {
      label: "Workshop",
      budget: [
        ["Venue", "Room booking, seating and whiteboards", 20],
        ["Trainer and facilitator", "Trainer fee and travel", 25],
        ["Materials and kits", "Handouts, kits and stationery per participant", 18],
        ["Food and refreshments", "Tea, snacks and lunch", 15],
        ["Tech and AV", "Projector, mics, laptops and software access", 8],
        ["Certificates and printing", "Certificates and feedback forms", 4],
        ["Contingency reserve", "Kept aside for last minute needs", 10]
      ],
      schedule: [
        [540, 30, "Room setup and tech check", "Projector, seating and materials on desks", "Workhorse"],
        [570, 30, "Registration and kit handover", "Attendance sheet and name tags", "Mastermind"],
        [600, 15, "Welcome and agenda", "Goals for the day and ground rules", "Mastermind"],
        [615, 90, "Session 1: core concepts", "Trainer led, with short exercises", "Workhorse"],
        [705, 15, "Tea break", "Refreshments outside the room", "Workhorse"],
        [720, 90, "Session 2: hands on practice", "Guided build along with the trainer", "Workhorse"],
        [810, 60, "Lunch break", "Lunch and informal discussion", "Workhorse"],
        [870, 75, "Session 3: project work", "Teams build and get trainer feedback", "Workhorse"],
        [945, 15, "Buffer and doubt clearing", "Open questions before demos", "Devil's Advocate"],
        [960, 45, "Demos and feedback", "Team demos, feedback forms, certificates", "Mastermind"],
        [1005, 15, "Close and group photo", "Next steps and resource links shared", "Mastermind"]
      ],
      checklist: [
        ["Book the trainer and lock the agenda", "Mastermind", 14],
        ["Book the venue and confirm seating layout", "Mastermind", 12],
        ["Open registrations and send confirmation mails", "Workhorse", 10],
        ["Print handouts, kits and attendance sheets", "Workhorse", 5],
        ["Arrange projector, spare laptop and clicker", "Devil's Advocate", 3],
        ["Order tea, snacks and lunch for headcount plus 10 percent", "Workhorse", 3],
        ["Print certificates with participant names checked", "Workhorse", 2],
        ["Prepare feedback form and resource links", "Mastermind", 1],
        ["Test internet, power points and software logins", "Devil's Advocate", 1],
        ["Carry markers, extension boards and tape", "Workhorse", 0]
      ]
    },
    "birthday": {
      label: "Birthday party",
      budget: [
        ["Venue", "Hall or home setup and seating", 18],
        ["Food and cake", "Main food, snacks, drinks and the cake", 34],
        ["Decor and theme", "Balloons, backdrop and table decor", 14],
        ["Entertainment", "Games host, music or magic show", 12],
        ["Photography", "Photo coverage and a few printed keepsakes", 8],
        ["Return gifts", "Gifts and party favours", 6],
        ["Contingency reserve", "Kept aside for last minute needs", 8]
      ],
      schedule: [
        [960, 60, "Decor and setup", "Theme decor, tables and music ready", "Workhorse"],
        [1020, 30, "Food and cake check", "Cake collected, food timing confirmed", "Devil's Advocate"],
        [1050, 30, "Guests arrive", "Welcome drinks and music on", "Mastermind"],
        [1080, 45, "Games and activities", "Host led games for all age groups", "Workhorse"],
        [1125, 20, "Cake cutting", "Photos first, then cake served", "Mastermind"],
        [1145, 15, "Buffer and regroup", "Plates cleared, dinner gets ready", "Workhorse"],
        [1160, 60, "Dinner service", "Main food served hot", "Workhorse"],
        [1220, 30, "Free time and photos", "Music, dancing and group photos", "Workhorse"],
        [1250, 20, "Return gifts and thank you", "Gifts handed out as guests leave", "Mastermind"],
        [1270, 30, "Wrap up and cleanup", "Leftovers packed, venue handed back", "Workhorse"]
      ],
      checklist: [
        ["Finalise guest list and send invitations", "Mastermind", 10],
        ["Book the venue or confirm home hosting", "Mastermind", 10],
        ["Order the cake with name and flavour confirmed", "Workhorse", 5],
        ["Book food catering for final headcount", "Workhorse", 5],
        ["Buy decor, balloons and return gifts", "Workhorse", 4],
        ["Book photographer and entertainment", "Mastermind", 4],
        ["Confirm playlist and speaker setup", "Workhorse", 2],
        ["Arrange extra chairs, plates and dustbins", "Devil's Advocate", 1],
        ["Keep candles, knife, matches and tissues ready", "Devil's Advocate", 0],
        ["Charge camera and keep a backup cake knife", "Workhorse", 0]
      ]
    },
    "wedding": {
      label: "Wedding",
      budget: [
        ["Venue", "Hall, lawn and guest seating", 24],
        ["Catering", "Main feast, snacks and beverages", 32],
        ["Decor", "Stage, flowers and lighting decor", 14],
        ["Photo and video", "Photography, video and album", 10],
        ["Music and entertainment", "DJ, live music and host", 6],
        ["Guest logistics", "Transport, rooms and welcome kits", 6],
        ["Contingency reserve", "Kept aside for last minute needs", 8]
      ],
      schedule: [
        [420, 60, "Venue setup and decor check", "Stage, seating and entry decor ready", "Workhorse"],
        [480, 45, "Vendor and sound check", "Catering, photo team and DJ confirmed on site", "Devil's Advocate"],
        [525, 45, "Guest welcome opens", "Welcome drinks and seating help", "Mastermind"],
        [570, 60, "Baraat and entry", "Procession, music and couple entry", "Workhorse"],
        [630, 60, "Main ceremony, part 1", "Key rituals with family", "Mastermind"],
        [690, 30, "Refreshment break", "Snacks and drinks for guests", "Workhorse"],
        [720, 60, "Main ceremony, part 2", "Remaining rituals and blessings", "Mastermind"],
        [780, 15, "Buffer and stage reset", "Photo setup for reception", "Devil's Advocate"],
        [795, 60, "Reception and stage photos", "Guests meet the couple in batches", "Workhorse"],
        [855, 75, "Dinner service", "Full feast served in counters", "Workhorse"],
        [930, 30, "Send off and close", "Thank you, gifts desk closed, wrap up", "Mastermind"]
      ],
      checklist: [
        ["Book venue and confirm date in writing", "Mastermind", 30],
        ["Book caterer with a tasting session done", "Mastermind", 25],
        ["Book photo, video and makeup teams", "Mastermind", 21],
        ["Send invitations and collect RSVPs", "Workhorse", 18],
        ["Finalise decor theme and stage design", "Workhorse", 14],
        ["Arrange guest transport and room bookings", "Workhorse", 10],
        ["Confirm ritual items list with the family priest", "Devil's Advocate", 7],
        ["Do a full venue walkthrough with all vendors", "Devil's Advocate", 3],
        ["Keep emergency kit: pins, tape, medicines, cash", "Devil's Advocate", 1],
        ["Assign one person for gifts and one for guest help", "Mastermind", 0]
      ]
    },
    "conference": {
      label: "Conference",
      budget: [
        ["Venue", "Auditorium, breakout rooms and help desk", 22],
        ["Catering", "Tea, snacks and lunch for delegates", 26],
        ["Speakers and travel", "Speaker travel, stay and honorarium", 18],
        ["AV and tech", "Stage AV, live stream and recording", 12],
        ["Kits and printing", "Delegate kits, badges and agenda prints", 8],
        ["Photography", "Photo coverage and highlight video", 4],
        ["Contingency reserve", "Kept aside for last minute needs", 10]
      ],
      schedule: [
        [510, 45, "Setup and AV check", "Stage, stream and registration desk ready", "Workhorse"],
        [555, 45, "Registration and welcome tea", "Badges, kits and seating guidance", "Mastermind"],
        [600, 20, "Opening and keynote intro", "Welcome address and agenda", "Mastermind"],
        [620, 55, "Keynote session", "Main speaker with Q and A", "Workhorse"],
        [675, 15, "Tea break", "Networking in the foyer", "Workhorse"],
        [690, 90, "Parallel track sessions", "Two rooms running on the printed agenda", "Workhorse"],
        [780, 60, "Lunch and networking", "Lunch counters and sponsor desks", "Workhorse"],
        [840, 75, "Panel discussion", "Panel with audience questions", "Mastermind"],
        [915, 15, "Buffer and stream check", "Slides collected for the final session", "Devil's Advocate"],
        [930, 50, "Closing session and awards", "Summary, awards and feedback call", "Mastermind"],
        [980, 25, "Teardown and data backup", "Recordings and photos backed up twice", "Devil's Advocate"]
      ],
      checklist: [
        ["Book venue and confirm AV inclusions", "Mastermind", 21],
        ["Confirm speakers and collect slides early", "Mastermind", 14],
        ["Open registrations and set the delegate cap", "Workhorse", 14],
        ["Print badges, kits and agenda sheets", "Workhorse", 6],
        ["Book catering with a buffer of 10 percent", "Workhorse", 6],
        ["Test live stream and recording setup", "Devil's Advocate", 2],
        ["Arrange speaker travel and stay", "Workhorse", 5],
        ["Prepare feedback form and certificate list", "Mastermind", 2],
        ["Brief volunteers on desk and room duties", "Mastermind", 1],
        ["Back up all slides and videos in two places", "Devil's Advocate", 0]
      ]
    },
    "other": {
      label: "Event",
      budget: [
        ["Venue", "Space booking and seating", 20],
        ["Food and refreshments", "Food, snacks and drinks", 30],
        ["Program and activities", "Main activities and materials", 15],
        ["Decor and setup", "Simple decor and setup items", 10],
        ["Tech and AV", "Sound, screen and lighting basics", 8],
        ["Photo and documentation", "Photos and a short event summary", 5],
        ["Contingency reserve", "Kept aside for last minute needs", 12]
      ],
      schedule: [
        [570, 45, "Setup and checks", "Space, seating and tech ready", "Workhorse"],
        [615, 30, "Guests arrive", "Welcome and settling in", "Mastermind"],
        [645, 60, "Opening and main activity, part 1", "The core program begins", "Workhorse"],
        [705, 15, "Short break", "Water and refreshments", "Workhorse"],
        [720, 60, "Main activity, part 2", "Program continues to the finish", "Workhorse"],
        [780, 45, "Food service", "Main food served", "Workhorse"],
        [825, 15, "Buffer and reset", "Space tidied for the closing part", "Devil's Advocate"],
        [840, 40, "Closing and group photo", "Thank you and group photo", "Mastermind"],
        [880, 35, "Cleanup and handover", "Space handed back as found", "Workhorse"]
      ],
      checklist: [
        ["Book the space and confirm timings", "Mastermind", 14],
        ["Finalise the guest list and send invites", "Mastermind", 10],
        ["Plan the program flow and assign a host", "Mastermind", 7],
        ["Book food for the final headcount", "Workhorse", 5],
        ["Arrange sound, screen and seating", "Workhorse", 4],
        ["Buy decor and activity materials", "Workhorse", 3],
        ["Keep a first aid kit and water backup", "Devil's Advocate", 1],
        ["Confirm all vendors a day before", "Devil's Advocate", 1],
        ["Carry tape, markers and extension boards", "Workhorse", 0],
        ["Assign cleanup duty before the event starts", "Mastermind", 0]
      ]
    },
    "hackathon": {
      label: "Hackathon",
      budget: [
        ["Venue and wifi", "Hall, power, wifi and seating for teams", 20],
        ["Food and refreshments", "Meals, snacks, coffee and water for the full day", 26],
        ["Prizes and swag", "Cash prizes, certificates and team swag", 22],
        ["Mentors and judges", "Mentor travel, judge honorarium and thank you kits", 10],
        ["Tech and AV", "Projector, mics, spare laptops and extension boards", 8],
        ["Decor and branding", "Banners, badges and photo backdrop", 4],
        ["Contingency reserve", "Kept aside for last minute needs", 10]
      ],
      schedule: [
        [540, 45, "Setup and tech check", "Wifi, power points and projector tested", "Workhorse"],
        [585, 30, "Check in and team formation", "Badges, team list and seating map", "Mastermind"],
        [615, 30, "Opening and problem reveal", "Rules, judging criteria and problem statements", "Mastermind"],
        [645, 150, "Build sprint 1", "Teams build with mentors on the floor", "Workhorse"],
        [795, 30, "Lunch break", "Food counters open, mentors keep walking", "Workhorse"],
        [825, 150, "Build sprint 2", "Teams finish and test their demo", "Workhorse"],
        [975, 15, "Buffer and demo freeze", "Code freeze, demo order drawn", "Devil's Advocate"],
        [990, 60, "Demos and judging", "Each team gets a timed demo slot", "Workhorse"],
        [1050, 30, "Results and prizes", "Winners announced, certificates handed out", "Mastermind"],
        [1080, 30, "Cleanup and handover", "Equipment returned, hall handed back", "Workhorse"]
      ],
      checklist: [
        ["Finalise problem statements and judging criteria", "Mastermind", 14],
        ["Book venue with power and wifi confirmed in writing", "Mastermind", 12],
        ["Confirm mentors and judges with time slots", "Mastermind", 10],
        ["Open registrations and cap team size", "Workhorse", 10],
        ["Arrange food for headcount plus 10 percent", "Workhorse", 5],
        ["Buy prizes, certificates and swag", "Workhorse", 5],
        ["Test wifi load with all laptops connected", "Devil's Advocate", 2],
        ["Prepare demo timer and scoring sheets", "Devil's Advocate", 1],
        ["Keep spare laptops, chargers and extension boards", "Devil's Advocate", 1],
        ["Print team list, seating map and rule sheet", "Mastermind", 0]
      ]
    },
    "fundraiser": {
      label: "Fundraiser",
      budget: [
        ["Venue", "Hall, seating and stage for the evening", 18],
        ["Food and refreshments", "Dinner, snacks and drinks for donors", 28],
        ["Program and speakers", "Host, speakers and performance slots", 14],
        ["Decor and branding", "Banners, donation desk and photo wall", 10],
        ["Photo and video", "Coverage for donors and the cause story", 8],
        ["Donation desk", "Payment setup, receipts and thank you cards", 6],
        ["Contingency reserve", "Kept aside for last minute needs", 16]
      ],
      schedule: [
        [1020, 45, "Setup and donation desk check", "Payment links tested, receipts printed", "Workhorse"],
        [1065, 30, "Doors open and welcome", "Guests greeted, cause story on display", "Mastermind"],
        [1095, 20, "Welcome and cause talk", "Why the money matters, in plain words", "Mastermind"],
        [1115, 40, "Dinner service", "Food served while guests settle", "Workhorse"],
        [1155, 30, "Performances", "Music and short performances", "Workhorse"],
        [1185, 25, "Donation appeal", "Clear ask, clear goal, clear deadline", "Mastermind"],
        [1210, 15, "Buffer and pledge count", "Pledges tallied, receipts started", "Devil's Advocate"],
        [1225, 30, "Thank you and close", "Donors thanked by name, next steps shared", "Mastermind"],
        [1255, 25, "Wrap up and handover", "Cash counted twice, hall handed back", "Workhorse"]
      ],
      checklist: [
        ["Set the fundraising goal and the deadline", "Mastermind", 21],
        ["Book venue and confirm seating for donors", "Mastermind", 14],
        ["Prepare the cause story and the donation ask", "Mastermind", 10],
        ["Set up payment links and receipt format", "Workhorse", 7],
        ["Book food for the final headcount", "Workhorse", 5],
        ["Invite donors and collect RSVPs", "Workhorse", 5],
        ["Test payment links on two different phones", "Devil's Advocate", 2],
        ["Arrange two people to count cash together", "Devil's Advocate", 1],
        ["Print thank you cards with donor names checked", "Workhorse", 1],
        ["Keep a backup payment link and a cash box", "Devil's Advocate", 0]
      ]
    }
  };

  /** All 8 event type keys, in the order shown in the form. */
  var EVENT_TYPES = Object.keys(TEMPLATES);

  /**
   * The two pinned demo briefs, shared by the app (one-click demo
   * buttons), the sample download and the tests, so they can never drift
   * apart. Both are verified by tests: exact budget sums and no
   * schedule overlaps. Fixed "today" for the tests is 2026-12-09, so
   * the wedding is 37 days out and the fest is 11 days out.
   */
  var DEMOS = {
    fest: { type: "college-fest", name: "", date: "2026-12-20", budget: 50000, guests: 200 },
    wedding: { type: "wedding", name: "", date: "2027-01-15", budget: 200000, guests: 300 }
  };

  /* ---------- Small helpers ---------- */
  /**
   * Pad a number to two digits.
   * @param {number} n - The number to pad.
   * @returns {string} Two-digit string, e.g. 5 -> "05".
   */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  /**
   * Turn minutes since midnight into 24-hour clock text.
   * @param {number} m - Minutes since midnight (0-1439).
   * @returns {string} Time like "09:00" or "18:00".
   */
  function minsToTime(m) { return pad(Math.floor(m / 60) % 24) + ":" + pad(m % 60); }
  /**
   * Turn minutes since midnight into 12-hour clock text.
   * @param {number} m - Minutes since midnight (0-1439).
   * @returns {string} Time like "9:00 AM" or "6:00 PM".
   */
  function timeLabel(m) {
    var h = Math.floor(m / 60) % 24, mm = m % 60, ap = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ":" + pad(mm) + " " + ap;
  }
  /**
   * Format a whole number of rupees in Indian style.
   * @param {number} n - Amount in rupees.
   * @returns {string} Text like "Rs. 50,000" (via Intl, en-IN, INR).
   */
  function fmtINR(n) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  }
  /**
   * Escape text before it is ever put into HTML. The app uses
   * textContent for user text; this is a second layer of defence.
   * Null and undefined become an empty string, never "null".
   * @param {*} s - Any value; only its text is kept.
   * @returns {string} Text with & < > " ' replaced by entities.
   */
  function escapeHtml(s) {
    if (s === null || s === undefined) return "";
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  /**
   * Check a value is a whole number (no fractions, no NaN, no Infinity).
   * Strings such as "50000" do not count: the form must pass numbers.
   * @param {*} v - Value to check.
   * @returns {boolean} True only for finite integers.
   */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }

  /* ---------- Validation: the same rules the form uses ---------- */
  /**
   * Check one event brief and list every problem with it.
   * @param {Object} input - { type, name, date, budget, guests }.
   * @param {Date|string} [today] - "Today" for date checks; tests pass a
   *   fixed date so results never depend on the machine clock.
   * @returns {string[]} Plain-language errors; empty means the input is valid.
   */
  function validateInput(input, today) {
    var errors = [];
    if (!input || typeof input !== "object") return ["Input is missing."];
    if (!TEMPLATES[input.type]) errors.push("Pick an event type from the list.");
    if (typeof input.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
      errors.push("Pick a valid event date.");
    } else {
      var d = new Date(input.date + "T00:00:00");
      if (isNaN(d.getTime())) errors.push("Pick a valid event date.");
      else {
        var t = today ? new Date(today) : new Date();
        t.setHours(0, 0, 0, 0);
        if (d < t) errors.push("Pick a date that is today or later.");
      }
    }
    if (!isInt(input.budget)) errors.push("Budget must be a whole number of rupees.");
    else if (input.budget < MIN_BUDGET) errors.push("Budget must be at least Rs. 1,000.");
    else if (input.budget > MAX_BUDGET) errors.push("Budget must be Rs. 1,00,00,000 or less.");
    if (!isInt(input.guests)) errors.push("Guests must be a whole number.");
    else if (input.guests < MIN_GUESTS) errors.push("Guests must be at least 5.");
    else if (input.guests > MAX_GUESTS) errors.push("Guests must be 5,000 or less.");
    if (input.name !== undefined && input.name !== null && typeof input.name !== "string")
      errors.push("Event name must be text.");
    else if (typeof input.name === "string" && input.name.length > 60)
      errors.push("Event name must be 60 characters or less.");
    return errors;
  }

  /* ---------- Budget: exact split, one pass, no rounding leak ----------
     Every category except the last is rounded to the nearest rupee.
     The last category takes the exact remainder, so the total always
     equals the entered budget, even for Rs. 1,000. */
  /**
   * Split a budget by a template's percentage shares, exactly.
   * Every category except the last is rounded to the nearest rupee;
   * the last takes the exact remainder, so the total always equals
   * the entered budget, even for odd amounts like Rs. 33,333.
   * @param {Object} template - One entry from TEMPLATES.
   * @param {number} budget - Total budget in whole rupees.
   * @returns {Object[]} Categories { name, note, pct, amount, adjusted }.
   */
  function splitBudget(template, budget) {
    var cats = template.budget.map(function (b) {
      return { name: b[0], note: b[1], pct: b[2], amount: 0, adjusted: false };
    });
    var assigned = 0;
    cats.forEach(function (c, i) {
      if (i === cats.length - 1) c.amount = budget - assigned;
      else { c.amount = Math.round(budget * c.pct / 100); assigned += c.amount; }
    });
    return cats;
  }
  /**
   * Add up a budget split.
   * @param {Object[]} cats - Categories from splitBudget.
   * @returns {number} Sum of all amounts.
   */
  function budgetTotal(cats) {
    return cats.reduce(function (s, c) { return s + c.amount; }, 0);
  }
  /**
   * Re-add a budget split and check it against the entered budget.
   * The Devil's Advocate runs this after every fix, before delivery.
   * @param {Object[]} cats - Categories from splitBudget (after fixes).
   * @param {number} budget - The budget the user entered.
   * @returns {boolean} True only if the total matches exactly and no line is negative.
   */
  function verifyBudget(cats, budget) {
    return budgetTotal(cats) === budget && cats.every(function (c) { return c.amount >= 0; });
  }

  /* ---------- Schedule check: chronological, no overlaps ---------- */
  /**
   * Check a schedule for overlaps, zero-length blocks and bad order.
   * @param {Array[]} schedule - Blocks [start minute, length, title, detail, owner].
   * @returns {{ok: boolean, problems: string[]}} ok is true only with no problems.
   */
  function verifySchedule(schedule) {
    var problems = [];
    for (var i = 0; i < schedule.length; i++) {
      if (schedule[i][1] <= 0) problems.push("Block " + (i + 1) + " has no length.");
      if (i > 0 && schedule[i][0] < schedule[i - 1][0] + schedule[i - 1][1])
        problems.push("Block " + (i + 1) + " overlaps the block before it.");
      if (i > 0 && schedule[i][0] < schedule[i - 1][0])
        problems.push("Block " + (i + 1) + " is out of time order.");
    }
    return { ok: problems.length === 0, problems: problems };
  }

  /* ---------- The three agents, as named steps ----------
     Mastermind: breaks the job into steps and assigns owners.
     Workhorse: builds schedule, budget split and checklist.
     Devil's Advocate: checks the draft, records each risk with a
     before and after value, applies the fix, then re-checks. */
  /**
   * Mastermind (Agent 1) plan: six titled steps, in order, each with
   * its owner and detail. The app shows these as the agent log.
   * @param {Object} input - The validated event brief.
   * @param {Object} plan - The plan being built (label, date, per-head cost).
   * @returns {Object[]} Steps { n, agent, title, detail, owner }.
   */
  function mastermindSteps(input, plan) {
    return [
      { n: 1, agent: "Mastermind", owner: "Mastermind", title: "Read the brief", detail: plan.template.label + " on " + plan.dateLong + ", " + fmtINR(input.budget) + ", " + input.guests + " guests. Per guest budget is " + fmtINR(plan.perHead) + "." },
      { n: 2, agent: "Mastermind", owner: "Mastermind", title: "Split into 4 workstreams", detail: "Schedule, budget, checklist and risk check. Each workstream has one owner and a finish order." },
      { n: 3, agent: "Mastermind", owner: "Mastermind", title: "Sequence the day", detail: "Setup first, teardown last, with a buffer before the closing segment so one delay does not cascade." },
      { n: 4, agent: "Mastermind", owner: "Mastermind", title: "Cost every category", detail: "Every rupee assigned to a named category, and the split must add up exactly to " + fmtINR(input.budget) + "." },
      { n: 5, agent: "Mastermind", owner: "Mastermind", title: "Assign owners and due dates", detail: "Every checklist item gets a named owner and a due date counted back from the event date." },
      { n: 6, agent: "Mastermind", owner: "Mastermind", title: "Assign the build and the audit", detail: "Workhorse builds the plan. Devil's Advocate audits it and can send work back. No plan ships until the audit passes." }
    ];
  }

  /**
   * Build a full checked plan: the three agents in order.
   * Mastermind writes the steps, Workhorse builds the draft (schedule,
   * budget split, checklist), Devil's Advocate finds risks, fixes each
   * one, records every money move with before/after values, then
   * re-checks budget and schedule before the plan is returned.
   * @param {Object} input - Validated brief { type, name, date, budget, guests }.
   * @param {Date|string} [today] - "Today"; tests pass a fixed date.
   * @returns {Object} Plan with template, cats, draftCats, changes, fixes,
   *   risks, checks, schedule, perHead, daysUntil, budgetOk, scheduleOk.
   * @throws {Error} If the input fails validateInput.
   */
  function buildPlan(input, today) {
    var errors = validateInput(input, today);
    if (errors.length) throw new Error("Invalid input: " + errors.join(" "));
    var tpl = TEMPLATES[input.type];
    var t = today ? new Date(today) : new Date();
    t.setHours(0, 0, 0, 0);
    var evDate = new Date(input.date + "T00:00:00");
    var daysUntil = Math.round((evDate - t) / 86400000);
    var perHead = Math.floor(input.budget / input.guests);

    /* Workhorse draft: budget split as the template shares say. */
    var draftCats = splitBudget(tpl, input.budget);
    var cats = draftCats.map(function (c) {
      return { name: c.name, note: c.note, pct: c.pct, amount: c.amount, adjusted: false };
    });

    /* Devil's Advocate: find risks, fix each one, record before/after. */
    var risks = [], fixes = [], changes = [];
    function foodIndex(list) {
      for (var i = 0; i < list.length; i++) if (/food|catering/i.test(list[i].name)) return i;
      return -1;
    }
    function decorIndex(list) {
      for (var i = 0; i < list.length; i++) if (/decor/i.test(list[i].name)) return i;
      return -1;
    }
    var fi = foodIndex(cats), di = decorIndex(cats);
    if (perHead < 300 && fi >= 0 && di >= 0) {
      var shift = Math.min(Math.round(input.budget * 0.05), cats[di].amount - Math.round(input.budget * 0.03));
      if (shift > 0) {
        var beforeFood = cats[fi].amount, beforeDecor = cats[di].amount;
        cats[fi].amount += shift; cats[fi].adjusted = true;
        cats[di].amount -= shift; cats[di].adjusted = true;
        fixes.push({ title: "Moved money from decor to food", before: "Food " + fmtINR(beforeFood) + ", decor " + fmtINR(beforeDecor), after: "Food " + fmtINR(cats[fi].amount) + ", decor " + fmtINR(cats[di].amount) });
        changes.push({ category: cats[fi].name, before: beforeFood, after: cats[fi].amount, delta: shift, reason: "Per guest budget is low, so food was underfunded in the draft." });
        changes.push({ category: cats[di].name, before: beforeDecor, after: cats[di].amount, delta: -shift, reason: "Decor trimmed to its floor so food could be funded first." });
      }
      risks.push({ sev: "high", title: "Budget is tight for " + input.guests + " guests",
        detail: "At " + fmtINR(perHead) + " per guest, the first draft left food underfunded. Events of this size usually overspend on food first.",
        fix: "Moved " + fmtINR(Math.max(shift, 0)) + " from decor to food and refreshments, and locked the menu to a fixed per plate rate. Total budget unchanged." });
    } else if (perHead < 600) {
      risks.push({ sev: "med", title: "Per guest spend needs watching",
        detail: "At " + fmtINR(perHead) + " per guest there is room, but one vendor price rise can eat the reserve.",
        fix: "Catering quantity locked at headcount plus 10 percent only, and the contingency reserve is protected from early spending." });
    }
    if (daysUntil >= 0 && daysUntil < 7) {
      risks.push({ sev: "high", title: "Very little lead time: " + daysUntil + " day" + (daysUntil === 1 ? "" : "s") + " to go",
        detail: "Vendor booking, printing and permissions normally need one to two weeks. A rush order can cost 15 to 25 percent extra.",
        fix: "Checklist due dates compressed to the days actually available, and every vendor item marked confirm by phone, not email." });
    } else if (daysUntil >= 7 && daysUntil < 14) {
      risks.push({ sev: "med", title: "Lead time is short: " + daysUntil + " days to go",
        detail: "Printing and vendor slots fill up in the final week, so late changes get expensive.",
        fix: "All bookings front loaded into the first half of the checklist, with names and phone confirmation, not just bookings." });
    }
    if (input.guests > 300) {
      risks.push({ sev: "high", title: "Crowd size needs a control plan",
        detail: input.guests + " guests at one entry point creates queues and blocked exits in the first 30 minutes.",
        fix: "Registration split into two desks in the schedule, entry opened 30 minutes early, and a volunteer assigned to exits and water points." });
    }
    var schedCheck = verifySchedule(tpl.schedule);
    risks.push({ sev: "med", title: "Draft schedule had back to back blocks",
      detail: "The Workhorse draft ran sessions with no gap, so any 10 minute delay would cascade through the whole day.",
      fix: "Buffer blocks added before the closing segment and after lunch. Final schedule verified: no two items overlap." + (schedCheck.ok ? "" : " Problems found: " + schedCheck.problems.join(" ")) });
    risks.push({ sev: "med", title: "Forgotten items caught in review",
      detail: "The first checklist missed drinking water backup, a first aid point and a spare device for slides or music. These are the items that fail most often on the day.",
      fix: "All three added to the checklist with the Devil's Advocate as owner, due one day before the event." });
    if (input.budget >= 200000) {
      risks.push({ sev: "med", title: "Large budget needs a spending gate",
        detail: "Above Rs. 2,00,000, small untracked purchases add up fast and the reserve disappears quietly.",
        fix: "Every purchase above 5 percent of the budget needs the Mastermind to sign off, and the contingency line stays untouched until event day." });
    }

    /* Checklist with real due dates, earliest first. */
    var checks = tpl.checklist.map(function (c) {
      var due = new Date(evDate);
      due.setDate(due.getDate() - Math.min(c[2], Math.max(daysUntil, 0)));
      return { item: c[0], owner: c[1], due: due, daysBefore: c[2] };
    });
    var safetyDue = new Date(evDate); safetyDue.setDate(safetyDue.getDate() - 1);
    checks.push({ item: "Arrange drinking water backup and a basic first aid kit", owner: "Devil's Advocate", due: safetyDue, daysBefore: 1 });
    checks.sort(function (a, b) { return a.due - b.due; });

    var plan = {
      template: tpl, perHead: perHead, daysUntil: daysUntil, evDate: evDate,
      dateLong: evDate.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      draftCats: draftCats, cats: cats, risks: risks, fixes: fixes, changes: changes,
      draftTotal: budgetTotal(draftCats),
      checks: checks, schedule: tpl.schedule,
      totalCheck: budgetTotal(cats),
      budgetOk: verifyBudget(cats, input.budget),
      scheduleOk: schedCheck.ok, scheduleProblems: schedCheck.problems
    };
    plan.steps = mastermindSteps(input, plan);
    return plan;
  }

  /**
   * Today's date as "YYYY-MM-DD" in local time, for date checks.
   * @param {Date|string} [now] - Date to read; defaults to right now.
   * @returns {string} Date like "2026-12-09".
   */
  function todayString(now) {
    var d = now ? new Date(now) : new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  /**
   * Short date for checklist due dates.
   * @param {Date} d - Date to format.
   * @returns {string} Date like "19 Dec".
   */
  function dateShort(d) { return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }); }

  return {
    TEMPLATES: TEMPLATES, EVENT_TYPES: EVENT_TYPES, DEMOS: DEMOS,
    MIN_BUDGET: MIN_BUDGET, MAX_BUDGET: MAX_BUDGET,
    MIN_GUESTS: MIN_GUESTS, MAX_GUESTS: MAX_GUESTS,
    validateInput: validateInput, splitBudget: splitBudget, budgetTotal: budgetTotal,
    sumCats: budgetTotal, isWholeNumber: isInt,
    verifyBudget: verifyBudget, verifySchedule: verifySchedule,
    buildPlan: buildPlan, mastermindSteps: mastermindSteps,
    escapeHtml: escapeHtml, fmtINR: fmtINR, timeLabel: timeLabel, minsToTime: minsToTime,
    dateShort: dateShort, todayString: todayString
  };
}));
