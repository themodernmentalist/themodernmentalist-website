// The Butler: the door sequence, the chat, and his brain.
// The brain is plain rules over The Butler/knowledge-base.md; enquiries go to
// /api/butler-enquiry, which files them in 17hats like the website's own form.
(function () {
  var BT_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  var BT_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Stops The Butler using the same flourish twice in one message: a repeated
  // standalone interjection is dropped, a repeated word inside a sentence is swapped.
  var BT_SWAP = { splendid: 'fine', glamorous: 'grand', marvellous: 'lovely', delighted: 'pleased', rather: 'quite', noted: 'recorded', indeed: 'truly', naturally: 'of course', personally: 'himself', lovely: 'charming' };
  function btTidy(text) {
    Object.keys(BT_SWAP).forEach(function (w) {
      var re = new RegExp('\\b' + w + '\\b', 'gi'), seen = 0;
      text = text.replace(new RegExp('(^|[.?!]\\s+)(how )?' + w + '\\.\\s+', 'gi'), function (m, lead) {
        seen++; return seen > 1 ? lead : m;
      });
      seen = 0;
      text = text.replace(re, function (m) {
        seen++;
        if (seen < 2) return m;
        var r = BT_SWAP[w];
        return m.charAt(0) === m.charAt(0).toUpperCase() ? r.charAt(0).toUpperCase() + r.slice(1) : r;
      });
    });
    return text.replace(/\s{2,}/g, ' ').trim();
  }

  function btOrd(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  // Finds a date like "12 June", "June 12th 2027" or "12/06/27" and returns a formal label.
  function btDate(text) {
    var s = text.toLowerCase(), r, d, m, y = null;
    var mon = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
    if ((r = s.match(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+' + mon + '(?:,?\\s+(\\d{4}))?')))) { d = +r[1]; m = r[2]; y = r[3]; }
    else if ((r = s.match(new RegExp('\\b' + mon + '\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?')))) { m = r[1]; d = +r[2]; y = r[3]; }
    else if ((r = s.match(/\b(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?\b/))) { d = +r[1]; m = +r[2] - 1; y = r[3]; }
    else return null;
    if (typeof m === 'string') m = BT_MONTHS.findIndex(function (x) { return x.indexOf(m) === 0; });
    if (m < 0 || m > 11 || d < 1 || d > 31) return null;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var year = y ? (+y < 100 ? 2000 + +y : +y) : today.getFullYear();
    if (!y && new Date(year, m, d) < today) year++;
    return btMake(d, m, year);
  }

  function btMake(d, m, year) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var dt = new Date(year, m, d);
    var label = BT_DAYS[dt.getDay()] + ' the ' + btOrd(d) + ' of ' + BT_MONTHS[m].charAt(0).toUpperCase() + BT_MONTHS[m].slice(1) + ' ' + year;
    return { label: label, past: dt < today, parts: { d: d, m: m, y: year } };
  }

  // What The Butler knows. Mirrors The Butler/knowledge-base.md.
  var BT_ANSWERS = [
    [/child|kids?\b|school/, "Grown-up audiences only, I'm afraid. No children's parties."],
    [/how (does|did|do) (he|edwin|you)|secret|how('?s| is) it done|reveal|explain the trick/, "Edwin would have my head. Again. Some things are best left a mystery."],
    [/are you (a |an )?(bot|ai|robot|real|human|person)|chatgpt/, "Made of code, yes. The manners are entirely my own."],
    [/who are you|your name|what are you/, "The Butler. 147 years of service. Please don't ask how."],
    [/britain|bgt|got talent|cowell/, "Four yeses on Britain's Got Talent. Edwin mentions it once or twice. A day."],
    [/mentalis|mind ?read|psychic|what is a mentalist/, "Psychology, not sleight of hand. Your guests' own thoughts become the show."],
    [/virtual|zoom|online|teams call|remote/, "Indeed. Virtual shows work unsettlingly well."],
    [/instagram|insta\b|socials?|tiktok/, "@themodernmentalist on Instagram."],
    [/booth/, "A neon-lit private corner of your party. An alternative to roaming close-up, same fee."],
    [/\bhost|\bmc\b|compere|emcee/, "He introduces speakers, keeps time and fills every gap with mind reading."],
    [/stage|after dinner|keynote/, "The whole room in on it, 5 guests or 5,000. Ten minutes to an hour."],
    [/close.?up|mingl|roaming|table/, "Group by group, at the bar or between courses. Usually 90 minutes to two hours."],
    [/package|service|offer|options|what can (he|edwin)|what does (he|edwin) do/, "Close-up, a stage show, hosting or the Magic Booth. Most clients mix them."],
    [/extra hour|another hour|additional hour|longer than|go longer|stay longer/, "Each extra hour is £350."],
    [/\btech|mics?\b|microphone|sound system|\bav\b|projector|hdmi|screen|requirement|need from (us|me)/, "Stage: two handheld mics, ideally a headset and a handheld, plus a screen with HDMI if possible. Close-up needs nothing."],
    [/what (does|will) (he|edwin) wear|dress code|black tie|outfit|attire/, "Whatever suits the room; Edwin will settle it with you. He owns a cravat. I've hidden it."],
    [/insur|liability|\bpli\b/, "Public liability up to £10 million. I checked. Twice."],
    [/language|speak (english|french|spanish|german|arabic)|translat|non.?english|foreign/, "Close-up can be silent and visual, so any language works."],
    [/notice|last.?minute|short notice|how far (in advance|ahead)|tomorrow|this weekend|next week/, "No minimum notice. Last-minute is rather his speciality."],
    [/celeb|famous|who has he|testimonial|review|client|worked with|brands|performed for|fooled/, "L'Oréal, Meta, Spotify, Soho House and more we can't print. Simon Cowell and KSI were left speechless."],
    [/showreel|video|watch|see (him|edwin)|in action|clip|footage|youtube/, "Edwin in action, as requested. Do mind the gasps."],
    [/wedding|bride|groom/, "A speciality. Close-up at the drinks reception gets both families talking. Shall I take the date?", true,
      "A speciality. Close-up at the drinks reception gets both families talking."],
    [/how many (people|guests)|audience size|small (group|event)|large event|big event/, "Anything from 5 guests to 5,000."],
    [/how long|duration|minutes|hours/, "Close-up: 90 minutes to two hours. Stage: ten minutes to an hour."],
    [/abroad|international|overseas|countr|destination|dubai|paris|new york|ibiza|monaco|europe|usa|america|spain|france|italy|switzerland|portugal|greece|mykonos|marrakech/, "30-plus countries so far. International is quoted bespoke; do tell me where."],
    [/travel|based|london|where (is|are)|surrey|hertfordshire|kent|essex|outside/, "Based near Canary Wharf. London travel is included; elsewhere, at cost."],
    [/how (soon|quickly|fast)|respon|reply|hear back|get back/, "Within 24 hours. Sooner, unless he's mid-trick."],
    [/deposit|pay|payment|invoice|cancel|refund|terms/, "A 10% deposit secures the date, non-refundable unless Edwin cancels. Balance due a week before."],
    [/e-?mail|phone|call|contact|speak to|talk to|real person|whatsapp/, "enquiries@themodernmentalist.com or +44 7359 342640. Or leave the details with me."],
    [/edwin/, "The Modern Mentalist. A decade of events in 30-plus countries. Derren Brown, minus the coat tails."],
    [/^(hi|hello|hey|good (morning|afternoon|evening)|evening|morning)\b/, "Good day. A question, or a date for the diary?"],
    [/thank|cheers|lovely|perfect|brilliant/, "A pleasure. It usually is."]
  ];
  var BT_INTL = /abroad|international|overseas|dubai|paris|new york|ibiza|monaco|europe|usa|america|spain|france|italy|switzerland|portugal|greece|mykonos|marrakech/;
  var BT_AWAY = /surrey|hertford|kent|essex|sussex|berkshire|bucks|oxford|cambridge|manchester|birmingham|leeds|liverpool|bristol|bath|brighton|cotswold|somerset|devon|cornwall|yorkshire|scotland|edinburgh|glasgow|wales|cardiff|outside london/;
  var BT_PLACE = /\b(dubai|paris|new york|ibiza|monaco|mykonos|marrakech|surrey|hertfordshire|kent|essex|sussex|berkshire|oxford|cambridge|manchester|birmingham|leeds|liverpool|bristol|bath|brighton|cotswolds|somerset|devon|cornwall|yorkshire|edinburgh|glasgow|cardiff)\b/;
  var BT_PRICE = /\bprices?\b|\bcosts?\b|how much|\bfees?\b|\bquote|\bcharge|\brates?\b|ballpark|estimate/;
  var BT_BUDGET = /budget|afford|cheaper|discount|too (much|expensive|pricey)|lower price|bit much|only have|out of (my|our) range/;
  var BT_ROUGH = ' Rough estimate only; Edwin will send an entirely tailored proposal.';
  var BT_SILLY = /sandwich|\btea\b|coffee|marry me|unicorn|dragon|lottery|pizza|alien|ghost|homework|dance with|walk my dog|tell me a joke|fetch|your favourite colou?r/;
  var BT_OCCASION = /(wedding|corporate|christmas|birthday|gala|conference|launch|awards|summer party|private party|anniversary|charity|engagement|bar mitzvah|bat mitzvah)/;
  var BT_ASK = {
    date: 'And the date, if you please?',
    occasion: "What's the occasion? I don't judge. Much.",
    area: "And where? I shan't turn up uninvited.",
    guests: "Roughly how many guests? I'll count the canapés.",
    who: 'And whom shall I say is enquiring?',
    email: 'The best email for Edwin, if you please.',
    phone: "A phone number? Or say 'skip'. I shan't be offended. Visibly."
  };
  var OPTIONS = {
    occasion: ['Corporate event', 'Private party', 'Wedding', 'Charity gala', 'Something else'],
    guests: ['0–50', '50–100', '100–200', '200+', '500+'],
    area: ['London', 'Outside London (e.g. Surrey)', 'Further afield', 'Abroad'],
    phone: ['Skip']
  };
  var CHIPS = [['Book Edwin', "I'd like to book Edwin"], ['See Edwin in action', 'Can I see Edwin in action?'], ["What's a mentalist?", 'What is a mentalist?'],
    ['Prices', 'How much does he cost?'], ["Who's he performed for?", 'Who has he performed for?']];

  function capName(raw) {
    return raw.replace(/\s+/g, ' ').trim().slice(0, 32).split(' ').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
  }

  // ---------------- The Butler's brain ----------------
  function Brain(name) {
    this.state = { name: name || '' };
    this.bk = {}; this.offered = false; this.mode = null; this.wantPrice = false;
    this.ctx = ''; this.notes = []; this.slip = null; this.video = false; this.lastEst = false;
  }
  Brain.prototype.guestsLabel = function () { var g = this.bk.guests; return /^\d+$/.test(g) ? 'around ' + g + ' guests' : /^[\d–+\- ]+$/.test(g) ? g + ' guests' : g; };
  Brain.prototype.venueLabel = function () { var bk = this.bk; return bk.area === 'London' ? bk.town + ', London' : bk.town + ' (' + bk.area + ')'; };
  Brain.prototype.townAsk = function () {
    var a = this.bk.area;
    if (a === 'London') return 'Which venue, or which part of London?';
    if (a === 'Abroad') return 'How glamorous. Which country or city?';
    return 'Nearest town or city?';
  };
  Brain.prototype.prompt = function (step) { return step === 'town' ? this.townAsk() : BT_ASK[step]; };
  Brain.prototype.nextStep = function () {
    var bk = this.bk;
    if (this.state.name) bk.who = this.state.name;
    var pre = '';
    if (this.wantPrice && !bk.estimate && bk.occasion && bk.guests && bk.area) {
      var est = this.estimate(this.ctx + ' ' + bk.occasion);
      bk.estimate = est.short;
      pre = est.text + ' ';
    }
    var order = this.mode === 'price' ? ['occasion', 'guests', 'area', 'town', 'date', 'who', 'email', 'phone'] : ['date', 'occasion', 'guests', 'area', 'town', 'who', 'email', 'phone'];
    for (var i = 0; i < order.length; i++) if (!bk[order[i]]) {
      bk.step = order[i];
      if (pre && order[i] === 'town') return pre + 'Now, ' + this.prompt('town').replace(/^(Splendid\. |How glamorous\. |And )/, '').replace(/^./, function (c) { return c.toLowerCase(); });
      if (pre && order[i] === 'date') return pre + BT_ASK.date.replace(/^And /, '').replace(/^./, function (c) { return c.toUpperCase(); });
      return pre + this.prompt(order[i]);
    }
    bk.step = 'done';
    this.sendSlip();
    var who = this.state.name ? ', ' + this.state.name : '';
    return pre + 'Splendid' + who + ". All noted and sent to Edwin. He'll reply to " + bk.email + " within 24 hours. Nothing's confirmed until he does.";
  };
  Brain.prototype.sendSlip = function () {
    var bk = this.bk, now = new Date();
    var rows = [
      ['Name', this.state.name || '—'], ['Date', bk.date], ['Occasion', bk.occasion], ['Where', this.venueLabel()],
      ['Guests', this.guestsLabel()], ['Email', bk.email], ['Phone', bk.phone],
      ['Rough estimate', bk.estimate || 'Not discussed'], ['Asked about', this.notes.length ? this.notes.join(' · ') : '—']
    ];
    var p = bk.dateParts;
    this.slip = {
      rows: rows.map(function (r) { return { k: r[0], v: r[1] }; }),
      time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      payload: {
        name: this.state.name, email: bk.email, phone: bk.phone === 'Not given' ? '' : (bk.phone || ''),
        date: p ? p.y + '-' + ('0' + (p.m + 1)).slice(-2) + '-' + ('0' + p.d).slice(-2) : '', dateLabel: bk.date,
        occasion: bk.occasion, guests: this.guestsLabel(), location: this.venueLabel(),
        estimate: bk.estimate || 'Not discussed', notes: this.notes.join(' · ')
      }
    };
  };
  Brain.prototype.estimate = function (t) {
    var bk = this.bk, area = bk.area || '';
    var where = t + ' ' + (bk.town || '').toLowerCase();
    if (area === 'Abroad' || (!area && BT_INTL.test(where))) return { short: 'Bespoke (international)', text: "Abroad, how glamorous. That's quoted bespoke, so I shan't guess." };
    var away = area ? area !== 'London' : BT_AWAY.test(where);
    var near = area ? area === 'Outside London' : /surrey|hertford|kent|essex|sussex|berkshire|bucks/.test(where);
    var close = /close.?up|mingl|roaming|drinks|reception|canap/.test(t), stage = /stage|\bshow\b|after dinner|keynote/.test(t), est, fee;
    if (/virtual|zoom|online|teams|remote/.test(t)) { fee = '£1,000'; est = 'roughly £1,000 for a virtual show'; away = false; }
    else if (/\bhost|\bmc\b|compere|emcee|awards/.test(t)) { fee = '£2,000'; est = 'roughly £2,000 for Edwin to host your evening'; }
    else if (close && stage) { fee = !away || near ? '£1,350' : '£1,750'; est = 'roughly ' + fee + ' for close-up plus a stage show'; }
    else if (stage || /conference/.test(t)) { fee = '£1,500'; est = 'roughly £1,500 for a stage show'; }
    else if (/booth/.test(t)) { fee = '£1,150 (2 hrs) / £1,500 (3 hrs)'; est = 'roughly £1,150 for the Magic Booth (two hours), £1,500 for three'; }
    else { fee = '£1,150'; est = 'roughly £1,150 for close-up (90 minutes to two hours)'; }
    if (away) { fee += ' + travel'; est += ', plus travel'; }
    this.lastEst = true;
    return { short: fee, text: 'For this type of event, ' + est + '.' + BT_ROUGH };
  };
  Brain.prototype.areaOf = function (s) {
    if (/abroad|international|overseas/.test(s) || BT_INTL.test(s)) return 'Abroad';
    if (/outside|home count|surrey|hertford|kent|essex|sussex|berkshire|bucks/.test(s)) return 'Outside London';
    if (/further|afield/.test(s) || BT_AWAY.test(s)) return 'Further afield';
    if (/london/.test(s)) return 'London';
    return null;
  };
  Brain.prototype.reply = function (raw) {
    var s = raw.toLowerCase(), bk = this.bk, self = this;
    this.ctx += ' ' + s;
    if (/\?/.test(raw) && !BT_SILLY.test(s) && this.notes.length < 5) this.notes.push(raw.replace(/\s+/g, ' ').trim());
    var active0 = bk.step && bk.step !== 'done';
    var resume = function () { return bk.step && bk.step !== 'done' ? ' Now then, ' + self.prompt(bk.step).replace(/^(Splendid|And|How glamorous)\.? /, '').replace(/^./, function (c) { return c.toLowerCase(); }) : ''; };

    if (BT_SILLY.test(s)) return { t: "I shall pretend I didn't hear that." + (active0 ? resume() : ' Your event, perhaps?'), silly: true };
    if (/child|kids?\b|school|\bsons?'?s?\b|daughter|\b(1[0-7]|[1-9])(st|nd|rd|th)? birthday/.test(s)) return { t: BT_ANSWERS[0][1] };
    var dt = btDate(raw);
    if (dt && dt.past) return { t: "That's already happened. Even Edwin can't manage that. Another date?", silly: true };

    // Their name, when they skipped the door.
    if (bk.step === 'who') {
      var nm = raw.replace(/^(it'?s|i'?m|my name is|this is|call me)\s+/i, '');
      if (/@|\d/.test(nm) || !nm.trim() || nm.length > 40) return { t: 'Just your name, if you please.' };
      if (/^edwin\b/i.test(nm)) return { t: 'Amusing. Edwin is upstairs. Your actual name, if you please.', silly: true };
      this.state.name = capName(nm);
      return { t: 'Very good, ' + this.state.name + '. ' + this.nextStep().replace(/^Splendid, [^.]*\. /, '') };
    }

    // Corrections: "I meant 2027", "actually 200 guests", "wrong email", etc.
    var cue = /\b(i meant|meant to (say|put|write)|actually|sorry|correction|wrong|typo|instead|change (it|the|my|that)|my mistake|oops|whoops|not \d)/.test(s);
    var again = active0 ? ' ' + this.prompt(bk.step) : '';
    var yr = s.match(/\b(20\d\d)\b/);
    if (yr && !dt && bk.dateParts && (cue || s.replace(/[^a-z0-9]/g, '').length <= 12)) {
      var nd = btMake(bk.dateParts.d, bk.dateParts.m, +yr[1]);
      if (nd.past) return { t: "That's in the past. Even Edwin can't manage that. Another year?", silly: true };
      bk.date = nd.label; bk.dateParts = nd.parts;
      return { t: 'My mistake entirely. ' + nd.label + ' it is.' + again };
    }
    if (cue) {
      var cleared = null;
      if (/wrong (date|day)|change (the |my )?date/.test(s) && !dt) { bk.date = null; bk.dateParts = null; cleared = true; }
      else if (/wrong (venue|place|location|town|city|area)|change (the |my )?(venue|location)/.test(s) && !this.areaOf(s)) { bk.area = null; bk.town = null; cleared = true; }
      else if (/wrong (email|e-mail|address)/.test(s) && !raw.match(/@/)) { bk.email = null; cleared = true; }
      else if (/wrong (number|phone)/.test(s) && !raw.match(/\d{7,}/)) { bk.phone = null; cleared = true; }
      else if (/wrong (guest|number of guests|headcount)/.test(s) && !/\d/.test(s)) { bk.guests = null; cleared = true; }
      if (cleared) { bk.estimate = null; return { t: 'Of course. Scratch that. ' + this.nextStep() }; }
      var fixed = [];
      if (dt && bk.date) { bk.date = dt.label; bk.dateParts = dt.parts; fixed.push(dt.label); }
      var em0 = raw.match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i);
      if (em0 && bk.email && bk.step !== 'email') { bk.email = em0[0]; fixed.push(em0[0]); }
      var gm0 = s.match(/(\d{1,5}\s*[–-]\s*\d{1,5}|\d{1,5}\+?)\s*(guests|people|pax|attendees|heads|of us)?/);
      if (gm0 && bk.guests && !dt && !em0 && bk.step !== 'guests' && !/\d{7,}/.test(s)) { bk.guests = gm0[1]; fixed.push(this.guestsLabel()); }
      var ar0 = this.areaOf(s);
      if (ar0 && bk.area && bk.step !== 'area') {
        bk.area = ar0; var pl0 = s.match(BT_PLACE);
        bk.town = pl0 ? pl0[0].replace(/\b\w/g, function (c) { return c.toUpperCase(); }) : (bk.step === 'town' ? null : bk.town);
        fixed.push(bk.town ? this.venueLabel() : ar0);
      }
      if (fixed.length) {
        if (bk.estimate) {
          var before = bk.estimate, re = this.estimate(this.ctx + ' ' + (bk.occasion || ''));
          bk.estimate = re.short;
          if (re.short !== before) fixed[fixed.length - 1] += '. That puts the rough figure at ' + re.short;
        }
        if (!bk.step || bk.step === 'done' || bk[bk.step]) { var n0 = this.nextStep(); return { t: 'Quite right. Corrected: ' + fixed.join(', ') + '. ' + n0 }; }
        return { t: 'Quite right. Corrected: ' + fixed.join(', ') + '.' + again };
      }
    }

    if (BT_BUDGET.test(s)) {
      if (!active0) this.offered = true;
      return { t: "A lower budget doesn't mean no. Drop Edwin a message; he'll find a package that works, or recommend someone else." + (active0 ? resume() : ' Shall I take your details?') };
    }

    var followUp = (this.lastEst || bk.estimate) && /^(what|how) about|^and (for|with|if)|^for an?\b|^what if/.test(s);
    this.lastEst = false;
    var priceQ = (BT_PRICE.test(s) || followUp) && !dt;
    var step = bk.step;

    // Pick up details, whether answered or offered in passing.
    var em = raw.match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i);
    var ph = raw.match(/(\+?\d[\d\s\-()]{7,}\d)/);
    var gm = s.match(/(\d{1,5}|a hundred|hundred)\s*(guests|people|pax|attendees|heads|of us)/);
    if (!gm && step === 'guests' && !dt && !priceQ) gm = /^\s*\d+\s*[–-]\s*\d+|\d+\+|\d+/.test(s) || /hundred|fifty|thirty|twenty|forty|sixty|seventy|eighty|ninety|thousand|dozen/.test(s) ? [raw, raw.trim()] : null;
    var occ = s.match(BT_OCCASION);
    var acks = [], arSet = false;
    if (dt) { bk.date = dt.label; bk.dateParts = dt.parts; acks.push(dt.label + '. A fine night for it.'); }
    if (em) bk.email = em[0];
    if (ph && !em && (step === 'phone' || /phone|call|mobile|number/.test(s))) bk.phone = ph[1].trim();
    if (gm) { bk.guests = gm[1]; if (!acks.length) acks.push('Marvellous.'); }
    var plain = !dt && !gm && !em && !priceQ && !/\?/.test(s);
    if (step === 'occasion' && plain) bk.occasion = /something else|other/.test(s) ? 'Event (details to follow)' : raw.trim().replace(/^(a|an|it'?s|it is|our|my)\s+/i, '');
    else if (occ && !bk.occasion) bk.occasion = occ[1] === 'christmas' ? 'Christmas party' : occ[1].charAt(0).toUpperCase() + occ[1].slice(1);
    var ar = this.areaOf(s);
    if (step === 'area' && plain) {
      bk.area = ar || 'Further afield';
      if (!/^(london|outside london.*|further afield|abroad)$/.test(s.trim())) bk.town = raw.trim();
      acks.push(bk.area === 'London' ? 'Ah, the capital.' : bk.area === 'Abroad' ? '' : 'Noted.');
    } else if (ar && !bk.area && step !== 'town') {
      bk.area = ar;
      arSet = true;
      if (!priceQ && !dt && !gm) acks.push('Noted.');
      var place = s.match(BT_PLACE);
      if (place && !bk.town) bk.town = place[0].replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    }
    if (step === 'town' && plain) { bk.town = raw.trim(); acks.push('Noted.'); }
    if (step === 'phone' && !ph && /skip|no\b|none|rather not|nope|^n\/?a/.test(s)) bk.phone = 'Not given';
    var filled = dt || em || gm || occ || arSet || (step === 'area' && bk.area) || (step === 'town' && bk.town) || (step === 'occasion' && bk.occasion) || (step === 'phone' && bk.phone);
    acks = acks.filter(function (a) { return a; });

    if (priceQ) {
      if (followUp && bk.estimate) {
        var adding = /\btoo\b|as well|also|\bplus\b|\badd/.test(s);
        var e2 = this.estimate(adding ? this.ctx + (/^£1,150/.test(bk.estimate) ? ' close-up' : '') : s + ' ' + (bk.occasion || ''));
        bk.estimate = e2.short;
        return { t: e2.text + resume() };
      }
      this.wantPrice = true;
      if (!this.mode) this.mode = 'price';
      if (bk.estimate) { var e3 = this.estimate(this.ctx + ' ' + (bk.occasion || '')); bk.estimate = e3.short; return { t: e3.text + resume() }; }
      var n1 = this.nextStep();
      if (bk.estimate) return { t: n1 };
      return { t: 'Talking money. Vulgar, but necessary. A few particulars first. ' + n1 };
    }

    var yes = /^(yes|yeah|yep|sure|please|go on|ok|okay|absolutely|certainly|let'?s|why not)\b/.test(s);
    var wantsBook = /\bbook|availab|free on|\bhire|enquir|reserve|check (the |a )?date|for my event/.test(s) || (yes && this.offered);
    this.offered = false;
    var active = bk.step && bk.step !== 'done';

    if (!dt && !wantsBook) {
      var hit = null;
      for (var i = 0; i < BT_ANSWERS.length; i++) if (BT_ANSWERS[i][0].test(s)) { hit = BT_ANSWERS[i]; break; }
      var question = /\?/.test(s) || /^(what|how|who|can|could|do|does|is|are|why|where|when|tell me)\b/.test(s);
      if (hit && !filled && (question || !active)) {
        if (hit[2] && !active) this.offered = true;
        if (/in action/.test(hit[1])) this.video = true;
        return { t: (active && hit[3] ? hit[3] : hit[1]) + resume() };
      }
    }
    if (active && !filled) {
      if (step === 'email') return { t: "That's not an email. I've seen a few. Again, if you please." };
      if (step === 'guests') return { t: "A rough number will do. I shan't hold you to it." };
      if (step === 'date') return { t: 'A date I can read, if you please. "14 June" will do.' };
      if (step === 'phone') return { t: "That's not a number. Try again, or say 'skip'." };
      return { t: "Forgive me, I didn't quite catch that." + resume() };
    }
    if (active || dt || wantsBook || filled) {
      if (!this.mode) this.mode = 'book';
      if (!acks.length) acks.push(active ? 'Very good.' : 'Delighted.');
      var next = this.nextStep();
      return { t: bk.step === 'done' ? next : acks.concat([next]).join(' ') };
    }
    this.offered = true;
    return { t: 'One for Edwin himself. Shall I take your details?' };
  };

  // ---------------- The page ----------------
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var loadedAt = Date.now();
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function recall(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // Scale the 390×844 door stage to cover a phone, or fit the height on a desktop.
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = vw > 600 ? vh / 844 : Math.max(vw / 390, vh / 844);
    $('stage').style.transform = 'translate(-50%, -50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  fit();

  // Hatch furniture.
  (function () {
    var hatch = $('hatch'), win = $('window'), x, y;
    var pos = [];
    for (x = 12; x <= 250; x += 26) { pos.push([x, 2]); pos.push([x, 89]); }
    for (y = 24; y <= 72; y += 24) { pos.push([2, y]); pos.push([255, y]); }
    pos.forEach(function (p) { var r = document.createElement('div'); r.className = 'rivet'; r.style.left = p[0] + 'px'; r.style.top = p[1] + 'px'; hatch.insertBefore(r, win); });
    for (var i = 0; i < 5; i++) { var s = document.createElement('div'); s.className = 'slat'; s.style.top = (i * 15.6) + 'px'; win.appendChild(s); }
  })();
  var slats = Array.prototype.slice.call(document.querySelectorAll('.slat'));
  function setShutter(open) {
    slats.forEach(function (s, i) {
      s.style.transitionDelay = (open ? (4 - i) * 110 : i * 90) + 'ms';
      s.style.transform = open ? 'rotateX(-86deg)' : 'none';
    });
  }

  var eye = new window.ButlerPortrait($('eye'), { framing: 'eye', w: 512, h: 156, phase: 'dormant' });
  var hubP = new window.ButlerPortrait($('hubPortrait'), { w: 170, h: 211, phase: 'dormant' });
  // ?door replays the full intro even for a returning guest.
  var forceDoor = /[?&]door\b/.test(location.search);
  var brain = new Brain(forceDoor ? '' : recall('butler.name'));
  var scene = 'closed';

  function zoom(mode) {
    var z = $('zoom');
    if (mode === 'enter') { z.style.transformOrigin = '193px 500px'; z.style.transform = 'scale(1.45)'; }
    else { z.style.transformOrigin = '193px 256px'; z.style.transform = mode === 'hatch' ? 'scale(1.25)' : 'none'; }
    $('vignette').style.opacity = mode === 'hatch' ? 1 : 0;
  }

  // Words fade in one at a time, at a measured pace.
  function typeWords(el, text, done) {
    el.textContent = '';
    var spans = text.split(' ').filter(Boolean).map(function (w) {
      var s = document.createElement('span'); s.className = 'w'; s.style.opacity = 0; s.textContent = w + ' '; el.appendChild(s); return s;
    });
    var t0 = Date.now();
    var iv = setInterval(function () {
      var n = Math.min(spans.length, Math.floor((Date.now() - t0) / 150) + 1);
      for (var i = 0; i < n; i++) spans[i].style.opacity = 1;
      if (onType) onType();
      if (n >= spans.length) { clearInterval(iv); if (done) later(done, 450); }
    }, 40);
    timers.push(iv);
  }
  var onType = null;

  function speakAtDoor(text, silly, done) {
    $('card').classList.add('on');
    eye.set({ phase: 'speaking', brow: !!silly });
    typeWords($('cardLine'), text, function () {
      later(function () { eye.set({ phase: 'still' }); }, 600);
      if (silly) later(function () { eye.set({ brow: false }); }, 2400);
      if (done) done();
    });
  }

  function openDoor() {
    scene = 'leaving';
    $('ask').classList.remove('on');
    $('card').classList.remove('on');
    $('skip').style.display = 'none';
    later(function () { setShutter(false); }, 600);
    later(function () { zoom('none'); }, 1000);
    later(function () { $('leaf').style.transform = 'rotateY(88deg)'; }, 1800);
    [5, 6, 7, 8].forEach(function (f, k) {
      later(function () { var im = document.querySelector('#hall img[data-f="' + f + '"]'); if (im) im.style.opacity = 1; }, 2100 + k * 200);
    });
    later(function () { zoom('enter'); }, 2700);
    later(function () { $('door').classList.add('gone'); hubP.set({ phase: 'present' }); }, 3500);
    later(function () { scene = 'hub'; }, 4400);
  }

  function knock() {
    $('knock').style.opacity = 1;
    [900, 1180].forEach(function (t) {
      later(function () { $('shake').style.transform = 'translateX(-2px)'; $('glint').style.opacity = 1; }, t);
      later(function () { $('shake').style.transform = 'translateX(2px)'; }, t + 60);
      later(function () { $('shake').style.transform = 'none'; $('glint').style.opacity = 0; }, t + 120);
    });
  }

  function startDoor() {
    var now = new Date(), hr = now.getHours();
    var time = (hr % 12 || 12) + ':' + ('0' + now.getMinutes()).slice(-2) + (hr < 12 ? 'am' : 'pm');
    var ask = function () { scene = 'ask'; $('ask').classList.add('on'); };
    if (reduce) {
      setShutter(true); eye.set({ phase: 'still', lean: true }); zoom('hatch');
      speakAtDoor(time + '. Right on time. Please enter your name.', false, ask);
      return;
    }
    $('knock').style.opacity = 0;
    later(knock, 0);
    later(function () { $('knock').style.opacity = 0; }, 1900);
    later(function () { zoom('hatch'); }, 2000);
    later(function () { setShutter(true); }, 3600);
    later(function () { eye.set({ phase: 'present' }); }, 4300);
    later(function () { eye.set({ lean: true }); }, 6900);
    later(function () { speakAtDoor(time + '. Right on time. Please enter your name.', false, ask); }, 7900);
  }

  $('ask').addEventListener('submit', function (e) {
    e.preventDefault();
    if (scene !== 'ask') return;
    var name = capName($('name').value || '');
    if (!name) { speakAtDoor("I'm afraid I can't announce a blank space. Your name, if you please.", true); return; }
    if (/^edwin\b/i.test(name)) { $('name').value = ''; speakAtDoor('Amusing. Edwin is upstairs. Your actual name, if you please.', true); return; }
    scene = 'reply';
    $('name').blur();
    brain.state.name = name;
    store('butler.name', name);
    $('ask').classList.remove('on');
    speakAtDoor('Ah, of course. ' + name + '. Edwin is expecting you. Please, do come in.', false, function () {
      openDoor();
      later(function () { hubSay('Welcome, ' + name + '. Do make yourself at home. Now, how may I be of service?'); }, 4900);
    });
  });

  $('skip').addEventListener('click', function () {
    clearTimers();
    $('door').classList.add('gone');
    scene = 'hub';
    hubP.set({ phase: 'present' });
    later(function () {
      hubSay(brain.state.name ? 'Welcome back, ' + brain.state.name + '. How may I be of service?' : 'Good day. Do make yourself at home. How may I be of service?');
    }, 1200);
  });

  // ---------------- Chat ----------------
  var thread = $('thread'), botTyping = false;
  function scrollDown() { thread.scrollTop = thread.scrollHeight; }
  onType = function () { if (scene === 'hub' || botTyping) scrollDown(); };

  function bubble(cls, text) {
    var d = document.createElement('div'); d.className = 'msg ' + cls;
    if (text != null) d.textContent = text;
    thread.appendChild(d); scrollDown();
    return d;
  }

  function hubSay(text, silly, done) {
    botTyping = true;
    hubP.set({ phase: 'speaking', brow: !!silly });
    renderChips(null);
    var el = bubble('bot');
    typeWords(el, text, function () {
      botTyping = false;
      renderChips(brain.bk.step);
      later(function () { hubP.set({ phase: 'still', brow: false }); }, 1000);
      if (done) done();
    });
    later(function () { renderChips(brain.bk.step); }, 300);
  }

  function renderChips(step) {
    var opts = step && OPTIONS[step];
    var box = $('chips');
    box.textContent = '';
    box.classList.toggle('wrap', !!opts);
    $('optLabel').classList.toggle('on', !!opts);
    (opts ? opts.map(function (o) { return [o, o]; }) : CHIPS).forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip' + (opts ? ' opt' : ''); b.textContent = c[0];
      b.addEventListener('click', function () { send(c[1]); });
      box.appendChild(b);
    });
  }

  function showVideo() {
    var wrap = document.createElement('div'); wrap.className = 'video';
    var f = document.createElement('iframe');
    f.src = 'https://player.vimeo.com/video/1245073592?title=0&byline=0&portrait=0&dnt=1';
    f.allow = 'autoplay; fullscreen; picture-in-picture';
    f.allowFullscreen = true;
    f.title = "Edwin's showreel";
    wrap.appendChild(f);
    thread.appendChild(wrap); scrollDown();
  }

  function showSlip(slip, sent) {
    var d = document.createElement('div'); d.className = 'slip';
    var head = '<div class="head"><div class="title">ENQUIRY FOR EDWIN</div><div class="no">No. 147 · ' + slip.time + '</div></div><div class="rows"></div>' +
      '<div class="foot"><div class="stamp">' + (sent ? 'SENT TO EDWIN' : 'NOT YET SENT') + '</div></div>';
    d.innerHTML = head;
    var rows = d.querySelector('.rows');
    slip.rows.forEach(function (r) {
      var row = document.createElement('div'); row.className = 'row';
      var k = document.createElement('div'); k.className = 'k'; k.textContent = r.k;
      var v = document.createElement('div'); v.className = 'v'; v.textContent = r.v || '—';
      row.appendChild(k); row.appendChild(v); rows.appendChild(row);
    });
    thread.appendChild(d); scrollDown();
  }

  function postEnquiry(slip) {
    var body = Object.assign({ company: '', elapsed: Date.now() - loadedAt }, slip.payload);
    return fetch('/api/butler-enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.ok; })
      .catch(function () { return false; });
  }

  function send(text) {
    var msg = (text || '').trim();
    if (!msg || scene !== 'hub') return;
    $('msg').value = '';
    bubble('guest', msg);
    var r = brain.reply(msg);
    r.t = btTidy(r.t);
    var wait = 650 + r.t.split(' ').length * 150;
    later(function () { hubSay(r.t, r.silly); }, 650);
    if (brain.video) { brain.video = false; later(showVideo, wait + 300); }
    if (brain.slip) {
      var slip = brain.slip; brain.slip = null;
      var sending = postEnquiry(slip);
      later(function () {
        sending.then(function (ok) {
          showSlip(slip, ok);
          if (!ok) hubSay("How embarrassing. The post appears delayed. Do email enquiries@themodernmentalist.com or ring +44 7359 342640 and mention The Butler.", true);
        });
      }, wait + 500);
    }
  }

  $('bar').addEventListener('submit', function (e) { e.preventDefault(); send($('msg').value); });

  renderChips(null);

  // Returning guests skip straight to the chat.
  if (brain.state.name) {
    $('door').classList.add('gone');
    scene = 'hub';
    hubP.set({ phase: 'present' });
    later(function () { hubSay('Welcome back, ' + brain.state.name + '. How may I be of service?'); }, 1400);
  } else {
    startDoor();
  }
})();
