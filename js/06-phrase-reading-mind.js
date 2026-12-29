"use strict";
    /* ============ lettura della frase: modi di dire, negazioni, contesto ============ */
    /* Ogni scena: emoji, movimento, effetti del testo. Il nome è anche quello dello sfondo. */
    var MIND = {
      amore:    { icons: ["❤️","💕","💖"], move: "sale", fx: ["battito","sboccio","poesia","aurora"] },
      cuorerotto:{ icons: ["💔","🥀"], move: "cade", fx: ["nebbia","svanisci","velluto","lente"] },
      mare:     { icons: ["🌊","🐚"], move: "onda", fx: ["riflesso","marea","galleggia"] },
      pioggia:  { icons: ["🌧️","💧"], move: "cade", fx: ["pioggia","foschia","velluto"] },
      tempesta: { icons: ["⛈️","⚡"], move: "cade", fx: ["impatto","ondaurto","ventata"] },
      notte:    { icons: ["🌙","⭐","✨"], move: "galleggia", fx: ["costellazione","lucciole","eclissi"] },
      sole:     { icons: ["☀️","🌅"], move: "sale", fx: ["cascataluce","bagliore","salita"] },
      fuoco:    { icons: ["🔥","✨"], move: "sale", fx: ["fiamma","neon","bagliore"] },
      cielo:    { icons: ["🕊️","☁️"], move: "vola", fx: ["decollo","planata","galleggia"] },
      strada:   { icons: ["🚗","🛣️"], move: "vola", fx: ["corsa","ventata","diagonale"] },
      citta:    { icons: ["🌃","🏙️"], move: "sale", fx: ["insegna","neon","salita"] },
      neve:     { icons: ["❄️","⛄"], move: "cade", fx: ["velluto","foschia","contorno"] },
      festa:    { icons: ["🎉","💃","🕺"], move: "scoppia", fx: ["battito","manifesto","ondaurto"] },
      musica:   { icons: ["🎵","🎶"], move: "sale", fx: ["respiroluce","galleggia","aurora"] },
      tempo:    { icons: ["⏳","🕰️"], move: "galleggia", fx: ["pendolo","lente","nebbia"] },
      sogno:    { icons: ["💭","✨","🌈"], move: "sale", fx: ["aurora","sboccio","profondo"] },
      fiori:    { icons: ["🌸","🌷"], move: "cade", fx: ["sboccio","poesia","galleggia"] },
      vuoto:    { icons: ["🌫️"], move: "galleggia", fx: ["nebbia","svanisci","profondo"] },
      ricordo:  { icons: ["📸","🎞️"], move: "galleggia", fx: ["lente","velluto","nebbia"] },
      speranza: { icons: ["🏮","🌟"], move: "sale", fx: ["salita","sboccio","aurora"] },
      pace:     { icons: ["🕊️","🍃"], move: "galleggia", fx: ["velluto","galleggia","respiroluce"] },
      spazio:   { icons: ["🪐","🚀","✨"], move: "vola", fx: ["costellazione","profondo","eclissi"] },
      natura:   { icons: ["🌲","⛰️"], move: "galleggia", fx: ["emersione","planata","aurora"] },
      paradiso: { icons: ["🪽","😇"], move: "cade", fx: ["cascataluce","bagliore","velluto"] },
      rabbia:   { icons: ["😤","💢"], move: "scoppia", fx: ["impatto","ondaurto","manifesto"] },
      paura:    { icons: ["😨","👁️"], move: "galleggia", fx: ["fantasmi","abisso","nebbia"] },
      passione: { icons: ["🌹","💋"], move: "sale", fx: ["neon","respiroluce","sboccio"] },
      lusso:    { icons: ["💎","👑","💸"], move: "cade", fx: ["scintillio","insegna","bagliore"] },
      fumo:     { icons: ["🚬","🥃"], move: "sale", fx: ["nebbia","foschia","lente"] },
      messaggi: { icons: ["💬","📱"], move: "sale", fx: ["cascatalettere","sollevo","lama"] },
      forza:    { icons: ["💪","⚡"], move: "sale", fx: ["impatto","decollo","manifesto"] },
      casa:     { icons: ["🏠","🕯️"], move: "galleggia", fx: ["velluto","sollevo","poesia"] },
      inganno:  { icons: ["🎭","🪞"], move: "galleggia", fx: ["lama","iride","saracinesca"] },
      gioia:    { icons: ["😊","🌈","✨"], move: "scoppia", fx: ["sboccio","bagliore","scintillio"] }
    };
    /* parole: "espressione regolare|emoji" (parola intera, senza accenti) */
    var MIND_WORDS = {
      amore: ["am(o|i|a|iamo|ano|are|ato|ata|avo|avi|ava|ero|erai|andoti|arti|armi|arsi|arci)|amor[ei]?|innamor\\w*|love[ds]?|loving|lover|amour|amor|❤️","cuor[ei]|heart[s]?|corazon|coeur|❤️","bac(io|i|iami|iarti|iare|iamo)|kiss(es|ed|ing)?|beso|💋","abbracc\\w*|stringi(mi|ti)?|stringerti|hug|hold(ing)?|🫂","tesoro|baby|darling|honey|sweetheart|💕"],
      cuorerotto: ["addio|goodbye|farewell|👋","piang(o|i|e|ere|endo|iamo)|piant[oi]|lacrim[ae]|cry(ing)?|cried|tear[s]?|😢","dolore|soffr\\w*|ferit[aeo]\\w*|male(dett\\w*)?!|pain|hurt\\w*|sorrow|💔","triste|tristezza|malinconi\\w*|sad(ness)?|blue(s)?!|🥀","manchi|manca(va|to|ta|nza)?|mancher\\w*|miss(ing)?|nostalgia|💔","bugi[ae]|tradi\\w*|lies?|lied|cheat\\w*|betray\\w*|💔","lasci(o|ato|ata|are|ami|armi|arti)|perso|persa|perdut\\w|perd(ere|erti|o|i)|lost|lose|losing|broken|🥀","rimpian\\w*|rimorso|sorry|regret\\w*|scusa(mi)?|🥺"],
      mare: ["mar[ei]|ocean[oi]?|sea|mer|🌊","ond[ae]|wave[s]?|marea|tide|🌊","spiaggia|riva|sabbia|beach|shore|sand|playa|🏖️","barca|nave|vela|boat|ship|sail\\w*|⛵","nuot\\w*|tuff\\w*|annego|annegare|swim\\w*|drown\\w*|🏊","fiume|lago|river|lake|💧","isola|island|🏝️"],
      pioggia: ["piov\\w*|pioggia|rain(ing|y|s)?|lluvia|🌧️","ombrell\\w|umbrella|☂️","gocce|goccia|drops?!|💧"],
      tempesta: ["tempest[ae]|temporale|uragano|bufera|storm[s]?|hurricane|⛈️","tuon[oi]|fulmin[ei]|lampo|lampi|thunder|lightning|⚡","guerra|battaglia|war!|fight(ing)?|⚔️","vulcano|volcano|🌋"],
      notte: ["nott[ei]|night[s]?|noche|nuit|tonight|stanotte|🌙","lun[ae]|moon(light)?|🌙","stell[ae]|star[s]?|starlight|⭐","buio|oscurita|dark(ness)?|🌑","sera|serata|mezzanotte|midnight|evening|🌌"],
      sole: ["sole|sun(shine|light|ny)?|☀️","alba|aurora|sunrise|dawn|🌅","tramont[oi]|sunset|🌇","estate|summer|caldo|🏖️","mattin\\w*|giorno|giorni|morning|☀️","luce|luci|splend\\w*|brill\\w*|light[s]?|shin(e|es|ing)|✨"],
      fuoco: ["fuoco|fuochi|fire|fuego|🔥","fiamm\\w*|flame[s]?|🔥","bruc\\w*|ard(e|ere|ente)|burn\\w*|🔥","inferno|hell|😈","cenere|ash(es)?!|fumo|smoke|💨"],
      cielo: ["ciel[oi]|sky|skies|ciel|☁️","vol(o|i|a|are|ando|iamo|ero|erei|erai)|fly(ing)?|flew|flies|🕊️","ali|wing[s]?|🪽","nuvol[ae]|cloud[s]?|☁️","liber[oaie]|liberta|free(dom)?|🕊️","vento|wind|🍃"],
      strada: ["strad[ae]|autostrada|road[s]?|highway|🛣️","macchina|auto|car[s]?|motore|🚗","corr(o|i|e|ere|endo|iamo)|scapp\\w*|run(ning)?|ran|🏃","viaggi\\w*|journey|travel\\w*|🧳","guid(o|a|are|ando)|driv(e|ing)|🚗","treno|stazione|train|🚂","aereo|plane|airplane|✈️","lontano|far!|away!|🌍"],
      citta: ["citta|city|town|🏙️","milano|roma|napoli|torino|bologna|york|london|paris|🌆","quartiere|piazza|street[s]?|vicol[oi]|block!|🌃","palazz\\w*|grattacielo|building[s]?|🏢","bar!|club|locale!|🍸"],
      neve: ["neve|nevic\\w*|snow\\w*|❄️","inverno|winter|🌨️","ghiacci\\w*|gelo|gelid\\w*|ice|frozen|🧊","freddo|fredda|cold|🥶","natale|christmas|🎄"],
      festa: ["ball(o|i|a|are|iamo|ando|ano)|danc(e|es|ing|er)|💃","festa|feste|party|🎉","discoteca|dj|🪩","brind\\w*|champagne|drink\\w*|bere|beviamo|🥂","salt(a|are|iamo)|jump\\w*|🎊","sballo|crazy|wild|🤪"],
      musica: ["musica|music|🎵","canzon[ei]|song[s]?|🎶","cant(o|i|a|are|ando|ami|iamo|er\\w)|sing(ing|s)?|sang|🎤","ritmo|rhythm|beat[s]?|🥁","chitarra|guitar|🎸","piano(forte)!|🎹","voce|voice|🗣️","radio|📻"],
      tempo: ["tempo|time[s]?!|⏳","ieri|yesterday|🕰️","domani|tomorrow|🗓️","sempre|forever|always!|♾️","aspett\\w*|wait(ing)?|⏰","anni|years?|🕰️","passato|futuro|past!|future|⌛"],
      sogno: ["sogn\\w*|dream\\w*|sueno|💭","dorm\\w*|sleep\\w*|asleep|😴","magi[ac]\\w*|magic\\w*|🪄","desider(io|i)!|wish\\w*|🌠","fantasia|immagin\\w*|imagin\\w*|🦄"],
      fiori: ["fior[ei]|flower[s]?|🌸","ros[ae]|rose[s]?!|🌹","primavera|spring!|🌷","giardino|garden|🪴","foglie|foglia|autunno|leaves!|autumn|🍂"],
      vuoto: ["vuot[oa]|empt(y|iness)|🕳️","solitudine|lonely|lonel\\w*|alone|🚶","silenzio|silence|quiet|🤫","niente|nulla|nothing|🌫️","ombr[ae]|shadow[s]?|fantasm\\w|ghost[s]?|👻","mor(te|ire|to|ta)|muoi\\w*|die[ds]?|dying|death|🕯️"],
      ricordo: ["ricord\\w*|memori\\w*|memory|remember\\w*|rammento|📸","foto\\w*|picture[s]?|photo[s]?|🖼️","nostalgia|nostalgic\\w*|🎞️","infanzia|childhood|🧸","diari[oi]|diary|📔"],
      speranza: ["speran\\w*|sper(o|i|a|are|iamo)|hope\\w*|🌟","credo|credi|crederci|credere|believ\\w*|faith|✨","domani migliore|rinasc\\w*|ricominc\\w*|reborn|🌱","preg(o|a|are|hiera)|pray\\w*|🙏"],
      pace: ["pace|peace(ful)?|🕊️","calm[oa]|calma|calm|🍃","respir\\w*|breath\\w*|😌","serenita|seren[oa]|tranquill\\w*|🌿","lentamente|piano!|slow(ly)?|🐢"],
      spazio: ["universo|universe|cosmo|🌌","pianet[ai]|planet[s]?|saturno|marte|🪐","spazio|space!|galassi[ae]|galax\\w*|🌠","razzo|rocket|astronaut\\w*|🚀","infinit[oaie]|infinity|endless|♾️","gravita|gravity|orbit\\w*|🛰️"],
      natura: ["montagn[ae]|mountain[s]?|⛰️","bosco|foresta|forest|woods|🌲","alber[oi]|tree[s]?|🌳","collin[ae]|prato|campagna|hills?|fields?|meadow|🌾","terra|earth|🌍"],
      paradiso: ["paradiso|heaven|paradise|✨","angel[oi]|angel[s]?|😇","dio|god|signore!|lord|🙏","anim[ae]|soul[s]?|🕊️","miracol\\w*|miracle[s]?|🌟"],
      rabbia: ["rabbia|furia|rage|angry|anger|😤","urlo|urla|urlare|grid[oaie]|gridare|scream\\w*|shout\\w*|🗣️","odi[oa]|odiare|hate[ds]?|💢","nemic[oi]|enemy|enemies|👊","basta!|🛑","rompo|rompere|spacco|spaccare|smash\\w*|💥","vaffanculo|fanculo|cazzo|fuck\\w*|damn|🤬"],
      paura: ["paura|terrore|fear\\w*|afraid|scared|😨","incub[oi]|nightmare[s]?|👁️","ansia|anxi\\w*|panic\\w*|😰","mostr[oi]|demon[ei]?|monster[s]?|👹","trem(o|i|a|are)|trembl\\w*|shak(e|ing)!|🫨","nascond\\w*|hid(e|ing)|🙈"],
      passione: ["passion[ei]|passion\\w*|🌹","desider(o|i|io|are)|desire|voglia|🫦","pelle|skin|✨","labbra|lips|💋","corp[oi]|body|bodies|🔥","sex\\w*|sexy|seduc\\w*|😏"],
      lusso: ["soldi|denaro|money|cash|contanti|💸","oro|gold(en)?|🥇","diamant[ei]|diamond[s]?|💎","ricc(o|a|hi|hezza)|rich|🤑","famos[oaie]|fama|fame|famous|star system|🌟","vinc\\w*|vittoria|win(ner|ning)?|champion\\w*|🏆","gucci|prada|rolex|ferrari|lamborghini|bentley|🛍️"],
      fumo: ["fum(o|i|a|are|iamo|ando)|smok\\w*|sigarett[ae]|cigarette[s]?|🚬","whisk(e)?y|vodka|gin|rum|tequila|🥃","ubriac\\w*|drunk|🥴","erba!|canna!|weed|🌿","vino|wine|🍷","birr[ae]|beer[s]?|🍺"],
      messaggi: ["messaggi\\w*|message[s]?|text(ing|ed)?|💬","telefon\\w*|cellulare|phone|📱","chiam(o|i|a|ami|ami|are|ata)|call(ed|ing)?|📞","scriv\\w*|scritt[oa]|writ\\w*|✍️","letter[ae]|letter[s]?|💌","parl(o|i|a|ano|are|iamo|ami)|talk\\w*|speak\\w*|💬"],
      forza: ["forza|forte|strong(er)?|strength|💪","lott\\w*|combatt\\w*|warrior|guerrier[oi]|🛡️","rialz\\w*|rise|rising|🚀","mai arrendersi|resist\\w*|survive\\w*|✊","potere|power(ful)?|energia|energy|⚡"],
      casa: ["casa|case|home|house|🏠","camera|stanza|room[s]?|🛏️","letto|bed|🛌","cucina|kitchen|🍳","famiglia|family|👪","mamma|mama|mom|mother|👩","papa|dad|father|👨","finestr[ae]|window[s]?|🪟"],
      inganno: ["finzione|fing(o|i|e|ere)|pretend\\w*|fake|🎭","specchi[o]?|mirror[s]?|🪞","segret[oi]|secret[s]?|🤫","maschera|mask|🎭","trucc[oh]i?!|giochi|gioco|game[s]?|🎲","illusion[ei]|illusion\\w*|🔮"],
      gioia: ["felic\\w*|happy|happiness|😊","rid(o|i|ere|iamo)|risat\\w|laugh\\w*|😄","sorris\\w*|sorrid\\w*|smile[sd]?|smiling|😊","gioia|joy|allegri\\w*|🥳","arcobaleno|rainbow|🌈","viv(o|i|a|ere|iamo)|alive|✨"]
    };
    /* Modi di dire: valgono più delle parole singole e le "coprono".
       [regex sulla frase, scena o "" (nessuna), peso, emoji] */
    var MIND_PHRASES = [
      ["cuor[ei]? (a|in) (pezzi|frantumi|mille pezzi)|cuor[ei]? (spezzat|infrant|rott)\\w*|spezz\\w* (il |i |mi il )?cuor\\w*|break\\w* (my|your|her|his) heart|broken heart|heartbr\\w*", "cuorerotto", 6, "💔"],
      ["cuore di (pietra|ghiaccio)|heart of (stone|ice)", "cuorerotto", 6, "🪨"],
      ["(mi|ci) manch(i|erai|ate|a)|miss(ing)? (you|u)", "cuorerotto", 5, "🥺"],
      ["senza (di )?(te|noi)|without you", "cuorerotto", 4, "💔"],
      ["non (posso |so |riesco a )?(vivo|vivere|stare|vivrei) senza( di)? te|(cant|can not) live without you", "amore", 8, "❤️"],
      ["ti (amo|voglio bene|adoro)|i love (you|u)|te (quiero|amo)|je t aime", "amore", 6, "❤️"],
      ["non (ti |mi )?(amo|ami|ama|amiamo) (piu)?|(dont|do not|doesnt|never) love (you|me)|(non|no) piu amore", "cuorerotto", 8, "💔"],
      ["(mi sono |ci siamo )?innamorat\\w*|fall(ing|en)? in love|fell in love|head over heels", "amore", 6, "😍"],
      ["mor\\w* d amore|muoio (per|di) te|dying for you", "amore", 6, "💘"],
      ["(sono|resto|rimango|sto|mi sento) (qui |cosi )?(da )?sol[oaie]|da sol[oaie]|on my own|all alone|by myself", "vuoto", 5, "🚶"],
      ["al settimo cielo|tre metri (sopra|sul) (il )?cielo|cloud nine|over the moon|on top of the world", "gioia", 6, "🥳"],
      ["(testa|la testa) (tra|fra) le nuvole|ad occhi aperti|like a dream|come in un sogno", "sogno", 5, "💭"],
      ["lacrime di gioia|tears of joy|mor\\w* dal ridere", "gioia", 6, "🥹"],
      ["pioggia di stelle|stelle cadenti|stella cadente|shooting stars?|falling stars?", "notte", 6, "🌠"],
      ["mare di (stelle)", "notte", 6, "🌌"],
      ["(un )?mare di \\w+|sea of \\w+", "", 3, ""],
      ["fuoco di paglia|acqua in bocca|romp\\w* il ghiaccio|break the ice|acqua passata", "", 3, ""],
      ["on fire|va a fuoco|prend\\w* fuoco|bruci\\w* dentro|fuochi d artificio|fireworks", "fuoco", 5, "🎆"],
      ["time flies|vola il tempo|il tempo vola", "tempo", 5, "⏳"],
      ["(non )?torn(i|a|er\\w*) piu|never (come|coming) back|per l ultima volta|last time", "cuorerotto", 4, "🥀"],
      ["per sempre|for ?ever( and ever)?", "tempo", 2, "♾️"],
      ["(fino all|till the |until )(alba|sunrise|morning)|tutta la notte|all night( long)?", "festa", 3, "🌙"],
      ["(alza\\w*|su) le mani|hands up|put your hands up", "festa", 5, "🙌"],
      ["(ti ricordi|do you remember|ai vecchi tempi|come una volta|like we used to)", "ricordo", 5, "📸"],
      ["non (mi )?arrend\\w*|never give up|wont give up|torno in piedi|mi rialzo", "forza", 6, "✊"],
      ["(ho|hai|avevo) paura|(im|i am) (so )?(afraid|scared)", "paura", 5, "😨"],
      ["(ho|sento) bisogno di aria|lasciami respirare|let me breathe", "paura", 4, "😮‍💨"],
      ["(la )?luce in fondo|light at the end", "speranza", 5, "🏮"],
      ["fino alle stelle|to the stars|to the moon( and back)?", "spazio", 5, "🚀"],
      ["mi (chiami|scrivi)|call me|text me", "messaggi", 4, "📱"],
      /* an ended or refused call covers the generic phone words:
         the handset goes down, it does not answer */
      ["(telefonata|chiamata|llamada|call) (interrotta|chiusa|finita|terminata|caduta|ended|dropped)|fine (della )?(chiamata|telefonata)|butt\\w+ giu|riagganc\\w*|riattacc\\w*|non rispond\\w*|hang\\w* up|hung up|dont answer|no contest\\w*", "messaggi", 9, "📵"],
      ["rispond\\w* (al telefono|alla chiamata)|answer the (call|phone)|pick up the (phone|call)", "messaggi", 6, "📞"],
      ["(che |mi )?parl\\w+ (d|di) amore|talk\\w* (of|about) love|love songs?", "amore", 6, "💞"],
      ["occhi (di|del|color) mare", "mare", 4, "👀"],
      ["colpo di fulmine|love at first sight", "amore", 8, "💘"],
      ["(mi|ci) (fai|fa) (morire|impazzire)|you drive me (crazy|wild|mad)", "passione", 6, "🫠"],
      ["(perdo|perso|perdere|persa) la testa|lose my mind|losing my mind|crazy (in love|about you|for you)", "passione", 6, "😵‍💫"],
      ["(falling|fall|fell) for (you|u|her|him)", "amore", 6, "😍"],
      ["(feel|feeling|felt) (so )?blue", "cuorerotto", 5, "😔"],
      ["out of the blue|once in a blue moon|piece of cake|break a leg|raining cats and dogs|by the way", "", 3, ""],
      ["(siamo|siete|restiamo|rimaste|lasciate|noi due|tutte) sole", "vuoto", 5, "🚶‍♀️"],
      ["piano piano|pian piano|a poco a poco|little by little", "pace", 4, "🐢"],
      ["(sei|per me sei) (il|un) mio sole|you are my sunshine|my sunshine", "amore", 7, "🥰"],
      ["non vedo l ora|cant wait|can not wait", "gioia", 5, "🤩"],
      ["in (un )?attimo|in the blink of an eye", "tempo", 4, "⚡"],
      ["(cuore|testa) (in|sulle) (gola|spalle)|in bocca al lupo|in gamba", "", 3, ""]
    ];
    /* oggetti e animali: solo l'emoji, non cambiano la scena */
    var MIND_THINGS = "cane|dog|🐶 gatto|cat|🐱 lupo|wolf|🐺 farfall\\w|butterfl\\w*|🦋 leone|lion|🦁 tigre|tiger|🐯 cavallo|horse|🐴 uccell\\w|bird[s]?|🐦 pesc[ei]|fish|🐟 serpente|snake|🐍 occh(i|io)|eyes?|👀 man[oi]|hand[s]?|🤝 door|🚪 chiav[ei]|key[s]?|🔑 re|regina|king|queen|👑 caffe|coffee|☕ vino|wine|🍷 birra|beer|🍺 pizza|🍕 libr[oi]|book[s]?|📖 specchio|mirror|🪞 regalo|gift|🎁 pistol\\w|gun[s]?|💥 letto|bed|🛏️ scarpe|shoes|👟 vestito|dress|👗 bambin[oaie]|child|kids?|🧒 mamma|mama|mom|👩 papa|dad|👨".split(" ");
    /* False friends: the same letters mean something else in another
       language. "sole" in an English line is "only", not the sun; "fame" in
       an Italian one is hunger, not glory. */
    var MIND_NOT = {
      en: wordSet("sole male mare case camera pace ali re cane sale porta rose2 fine via mani ore due dire sera"),
      it: wordSet("fame far die pale son mine ora2 ride2"),
      es: wordSet("sole male case pace fame far son die")
    };
    var MIND_RX = null;
    function mindCompile() {
      MIND_RX = [];
      var add = function (scene, src) {
        var cut = src.lastIndexOf("|"), icon = src.slice(cut + 1), body = src.slice(0, cut);
        /* "!" = parola ambigua: conta poco */
        if (/[a-z]/i.test(icon)) { body = src; icon = scene ? MIND[scene].icons[0] : ""; }
        var weak = body.indexOf("!") >= 0; body = body.replace(/\(!\)|!/g, "");
        MIND_RX.push({ scene: scene, icon: icon, w: weak ? 0.6 : 2, rx: new RegExp("^(?:" + body + ")$") });
      };
      Object.keys(MIND_WORDS).forEach(function (k) { MIND_WORDS[k].forEach(function (s) { add(k, s); }); });
      MIND_THINGS.forEach(function (s) { add("", s); });
      MIND_PHRASES.sort(function (a, b) { return b[2] - a[2]; });
      MIND_PHRASES.forEach(function (p) { p.re = new RegExp("(?:^| )(?:" + p[0] + ")(?= |$)", "g"); });
    }
    var MIND_NEG = /^(non|no|mai|senza|nessun[oa]?|niente|not|never|dont|cant|wont|without|doesnt|didnt|aint|stop|smetti|basta)$/;
    var MIND_OPPOSITE = { amore: "cuorerotto", gioia: "cuorerotto", festa: "vuoto", pace: "rabbia", paura: "forza", speranza: "vuoto", cuorerotto: "gioia", pioggia: "sole", sole: "pioggia", vuoto: "amore" };
    function mindNorm(s) {
      return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’`´](?=(t|s|re|ll|ve|m|d)\b)/g, "")
        .replace(/[^a-z]+/g, " ").trim();
    }
    function mindParse(text, songLang) {
      if (!MIND_RX) mindCompile();
      var lang = stageLineLanguage(text) || songLang || null, not = MIND_NOT[lang] || {};
      var tokens = [], emo = {}, score = {}, hits = [], str = "";
      text.trim().split(/\s+/).forEach(function (word, wi) {
        var endsClause = /[,.;:!?]$/.test(word);
        mindNorm(word).split(" ").forEach(function (t, n, all) {
          if (!t) return;
          tokens.push({ t: t, wi: wi, at: str.length ? str.length + 1 : 0, used: false, end: endsClause && n === all.length - 1 });
          str += (str ? " " : "") + t;
        });
      });
      var put = function (tok, scene, icon, w) {
        if (scene) score[scene] = (score[scene] || 0) + w;
        if (icon && (!emo[tok.wi] || emo[tok.wi].w < w)) emo[tok.wi] = { icon: icon, w: w, scene: scene, move: scene ? MIND[scene].move : "galleggia" };
      };
      MIND_PHRASES.forEach(function (p) {
        p.re.lastIndex = 0;
        var m;
        while ((m = p.re.exec(str))) {
          var from = m.index + (m[0].charAt(0) === " " ? 1 : 0), to = m.index + m[0].length;
          var inside = tokens.filter(function (k) { return k.at >= from && k.at < to; });
          if (!inside.length || inside.some(function (k) { return k.used; })) continue;
          inside.forEach(function (k) { k.used = true; });
          if (p[1] || p[3]) put(inside[inside.length - 1], p[1], p[3], p[2]);
        }
      });
      tokens.forEach(function (tok, i) {
        if (tok.used || not[tok.t]) return;
        /* "ho letto" is reading, not a bed */
        if (lang === "it" && tok.t === "letto" && i && /^(ho|hai|ha|abbiamo|avete|hanno|avevo|avevi)$/.test(tokens[i - 1].t)) return;
        var hit = null;
        for (var r = 0; r < MIND_RX.length && !hit; r++) if (MIND_RX[r].rx.test(tok.t)) hit = MIND_RX[r];
        if (!hit) return;
        var neg = false;
        for (var j = Math.max(0, i - 3); j < i; j++) if (tokens[j].end) neg = false; else if (!tokens[j].used && MIND_NEG.test(tokens[j].t)) neg = true;
        if (neg) {
          var other = MIND_OPPOSITE[hit.scene];
          if (other) put(tok, other, MIND[other].icons[0], hit.w * 0.9);
          return; /* "niente mare": nessuna emoji letterale */
        }
        put(tok, hit.scene, hit.icon, hit.w);
      });
      var order = Object.keys(score).sort(function (a, b) { return score[b] - score[a]; });
      return { emo: emo, score: score, scene: order[0] || null, best: order[0] ? score[order[0]] : 0 };
    }
    var mindSong = { lines: null, parsed: [], top: null };
    /* paint the song's emoji ahead of time, one per idle moment, so a new
       line never waits for them */
    function mindPrewarm(parsed) {
      var icons = [];
      parsed.forEach(function (p) {
        if (p) Object.keys(p.emo).forEach(function (k) { if (icons.indexOf(p.emo[k].icon) < 0) icons.push(p.emo[k].icon); });
      });
      (function next() {
        if (!icons.length) return;
        emojiSprite(icons.pop());
        setTimeout(next, 120);
      })();
    }
    var mindPrepareJob = null;
    function mindPrepareStart(lines) {
      var lang = stageLineLanguage(lines.map(function (l) { return l.text || ""; }).join(" "));
      mindSong = { lines: lines, lang: lang, parsed: new Array(lines.length), total: {}, top: null,
        last: null, lastAt: -9, shown: 0, prepared: 0, ready: false };
      return mindSong;
    }
    function mindPrepareChunk(song, budget) {
      var end = Math.min(song.lines.length, song.prepared + budget);
      for (var i = song.prepared; i < end; i++) {
        var l = song.lines[i], p = l.text ? mindParse(l.text, song.lang) : null;
        song.parsed[i] = p;
        if (p) Object.keys(p.score).forEach(function (k) { song.total[k] = (song.total[k] || 0) + p.score[k]; });
      }
      song.prepared = end;
      if (end >= song.lines.length) {
        var top = Object.keys(song.total).sort(function (a, b) { return song.total[b] - song.total[a]; })[0] || null;
        song.top = top && song.total[top] >= 4 ? top : null;
        song.ready = true;
        mindPrewarm(song.parsed);
      }
      return song.ready;
    }
    /* Parse the song in small idle slices while the cover/title intro is
       on screen, instead of paying for every regex on the first lyric. */
    function mindPrepareSoon() {
      var lines = (S.lyrics && S.lyrics.lines) || [];
      if (!lines.length || (mindSong.lines === lines && mindSong.ready)) return;
      var song = mindSong.lines === lines ? mindSong : mindPrepareStart(lines);
      if (mindPrepareJob && mindPrepareJob.song === song) return;
      var job = mindPrepareJob = { song: song };
      var step = function () {
        if (mindPrepareJob !== job || mindSong !== song) return;
        if (mindPrepareChunk(song, 10)) { mindPrepareJob = null; return; }
        if (window.requestIdleCallback) requestIdleCallback(step, { timeout: 120 });
        else setTimeout(step, 16);
      };
      if (window.requestIdleCallback) requestIdleCallback(step, { timeout: 120 });
      else setTimeout(step, 0);
    }
    function mindPrepare() {
      var lines = (S.lyrics && S.lyrics.lines) || [];
      var song = mindSong.lines === lines ? mindSong : mindPrepareStart(lines);
      if (!song.ready) mindPrepareChunk(song, lines.length); /* seek/first line before idle finished */
      return song;
    }
    /* La frase più il suo contesto: righe vicine e tema del brano. */
    function mindRead(text, index) {
      var song = mindPrepare();
      /* The current line was already parsed for the whole song: do not
         run hundreds of regexes again in the transition frame. Clone the
         small result because the caller may trim/replace its emoji map. */
      var cachedHere = song.parsed[index];
      var here = cachedHere && song.lines[index] && song.lines[index].text === text
        ? { emo: Object.assign({}, cachedHere.emo), score: cachedHere.score, scene: cachedHere.scene, best: cachedHere.best }
        : mindParse(text, song.lang);
      var total = {};
      Object.keys(here.score).forEach(function (k) {
        total[k] = here.score[k];
        [index - 1, index + 1].forEach(function (i) { var p = song.parsed[i]; if (p && p.score[k]) total[k] += p.score[k] * 0.3; });
        if (song.top === k) total[k] += 0.5;
      });
      var scene = Object.keys(total).sort(function (a, b) { return total[b] - total[a]; })[0] || null;
      var strength = 1, own = !!scene;
      if (scene && total[scene] < 1) scene = null, own = false; /* indizio troppo debole */
      if (!scene) {
        /* la scena precedente resta per un paio di righe, poi quella del brano */
        if (song.last && index - song.lastAt >= 0 && index - song.lastAt <= 2) { scene = song.last; strength = 0.75; }
        else if (song.top) { scene = song.top; strength = 0.55; }
        else if ((stage.arc || 0.55) > 0.72) { scene = "forza"; strength = 0.5; }
        else if ((stage.arc || 0.55) < 0.4) { scene = "pace"; strength = 0.6; }
      } else { song.last = scene; song.lastAt = index; }
      /* altri linguaggi: ripiega sui dizionari già presenti */
      var italianOrEnglish = !songIsCroatian();
      if (!italianOrEnglish) {
        here.emo = {};
        text.trim().split(/\s+/).forEach(function (w, i) {
          var t = stageTheme(w, text);
          if (!t) return;
          var key = Object.keys(MIND).filter(function (k) { return MIND[k].icons.indexOf(t.icons[0]) >= 0; })[0] || null;
          here.emo[i] = { icon: t.icons[0], w: 2, scene: key, move: t.move };
          if (key && !own) { scene = key; own = true; strength = 1; }
        });
      }
      /* al massimo cinque emoji, le più sicure, mai due uguali */
      var seen = {}, keep = {};
      Object.keys(here.emo).sort(function (a, b) { return here.emo[b].w - here.emo[a].w; }).forEach(function (wi) {
        var e = here.emo[wi];
        if (!seen[e.icon] && Object.keys(keep).length < 5) { seen[e.icon] = 1; keep[wi] = e; }
      });
      return { scene: scene, own: own, strength: strength, emo: keep, fx: own ? MIND[scene].fx.filter(function (n) { return STAGE_FX[n]; }) : [],
        rain: own && total[scene] >= 2.5 ? MIND[scene] : null };
    }

