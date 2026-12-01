(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const screen = $('#screen');
  const colors = [
    {id:'red', name:'Rouge', hex:'#c92b35', file:'RED_model_FACE_SSFD.png'},
    {id:'blue', name:'Bleu', hex:'#1558d7', file:'BLEU_model_FACE_SSFD.png'},
    {id:'green', name:'Vert', hex:'#07974f', file:'GREEN_model_FACE_SSFD.png'},
    {id:'pink', name:'Rose', hex:'#e94391', file:'ROSE_model_FACE_SSFD.png'},
    {id:'yellow', name:'Jaune', hex:'#f1bb16', file:'JAUNE_model_FACE_SSFD.png'},
    {id:'purple', name:'Violet', hex:'#7128c8', file:'VIOLET_model_FACE_SSFD.png'}
  ];
  const filters=document.createElementNS('http://www.w3.org/2000/svg','svg');
  filters.setAttribute('aria-hidden','true');filters.setAttribute('width','0');filters.setAttribute('height','0');filters.style.position='absolute';
  filters.innerHTML=`<defs>${colors.filter(c=>c.id!=='red').map(c=>`<filter id="peek-${c.id}" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 -5 0 0 -0.2" result="redMask"/><feComponentTransfer in="redMask" result="clothingMask"><feFuncA type="discrete" tableValues="0 0 0 1 1 1 1 1"/></feComponentTransfer><feFlood flood-color="${c.hex}" result="tint"/><feComposite in="tint" in2="clothingMask" operator="in" result="coloredClothing"/><feBlend in="coloredClothing" in2="SourceGraphic" mode="${c.id==='yellow'?'screen':'color'}"/></filter>`).join('')}</defs>`;
  document.body.appendChild(filters);
  const doors = [{name:'rouge',image:'DOOR_red.png'}, {name:'bleue',image:'DOOR_bleu.png'}, {name:'verte',image:'DOOR_green.png'}];
  const cards = [
  {
    "theme": "Entre nous",
    "q": "Pour notre prochaine soirée ensemble, tu préfères…",
    "a": [
      "Revivre une soirée mémorable",
      "Improviser une nouvelle aventure",
      "Préparer une surprise au groupe"
    ]
  },
  {
    "theme": "Entre nous",
    "q": "Quand on se retrouve, ton moment préféré est…",
    "a": [
      "Les retrouvailles et les premières nouvelles",
      "Les discussions qui durent",
      "Le moment où tout part en fou rire"
    ]
  },
  {
    "theme": "Entre nous",
    "q": "Pour garder une trace de cette soirée, tu choisirais…",
    "a": [
      "Une photo de tout le monde",
      "Une courte vidéo improvisée",
      "Un objet ou un mot à conserver"
    ]
  },
  {
    "theme": "Entre nous",
    "q": "Pour réunir le groupe, tu proposerais plutôt…",
    "a": [
      "Un repas qui s’éternise",
      "Une activité à découvrir ensemble",
      "Une sortie décidée au dernier moment"
    ]
  },
  {
    "theme": "Entre nous",
    "q": "Si le groupe doit choisir un programme, tu préfères…",
    "a": [
      "Prévoir les grandes étapes",
      "Choisir une idée et improviser",
      "Décider ensemble au fur et à mesure"
    ]
  },
  {
    "theme": "Entre nous",
    "q": "Pour fêter une bonne nouvelle ensemble, tu choisis…",
    "a": [
      "Un repas dans un endroit familier",
      "Une sortie dans un nouvel endroit",
      "Une soirée surprise à la maison"
    ]
  },
  {
    "theme": "Souvenirs",
    "q": "Quel souvenir de groupe aimerais-tu revivre ?",
    "a": [
      "Une soirée qui nous a fait rire",
      "Une journée qui ne s’est pas passée comme prévu",
      "Un moment calme où on a vraiment discuté"
    ]
  },
  {
    "theme": "Souvenirs",
    "q": "Si tu pouvais retrouver une image de votre groupe, ce serait…",
    "a": [
      "Une photo prise sur le vif",
      "Une photo où tout le monde pose",
      "Une photo d’un lieu qui vous rappelle quelque chose"
    ]
  },
  {
    "theme": "Souvenirs",
    "q": "Pour raconter une aventure du groupe, tu commencerais par…",
    "a": [
      "Le début et le contexte",
      "Le moment le plus drôle",
      "Ce qui s’est passé à la fin"
    ]
  },
  {
    "theme": "Souvenirs",
    "q": "Quel genre de souvenir te revient le plus facilement ?",
    "a": [
      "Une phrase que quelqu’un a dite",
      "Un lieu où vous étiez ensemble",
      "Une situation inattendue"
    ]
  },
  {
    "theme": "Souvenirs",
    "q": "Si vous reparliez d’un ancien moment ensemble, tu choisirais…",
    "a": [
      "Un fou rire partagé",
      "Une petite galère devenue drôle",
      "Une discussion qui t’a marqué"
    ]
  },
  {
    "theme": "Souvenirs",
    "q": "Pour retrouver l’ambiance d’un ancien moment, tu choisirais…",
    "a": [
      "Réécouter la musique de ce jour-là",
      "Retourner dans le même lieu",
      "Revoir les photos ou vidéos"
    ]
  },
  {
    "theme": "Évasion",
    "q": "Pour un week-end ensemble, tu choisis…",
    "a": [
      "Une maison au bord d’un lac",
      "Un chalet à la montagne",
      "Une cabane dans la forêt"
    ]
  },
  {
    "theme": "Évasion",
    "q": "Lors d’un week-end ensemble, tu préfères commencer par…",
    "a": [
      "Explorer les alentours",
      "Vous installer et discuter",
      "Préparer une activité pour plus tard"
    ]
  },
  {
    "theme": "Évasion",
    "q": "Pour découvrir une ville ensemble, tu préfères…",
    "a": [
      "Flâner sans itinéraire",
      "Suivre les conseils d’une personne du coin",
      "Choisir quelques lieux à voir avant de partir"
    ]
  },
  {
    "theme": "Évasion",
    "q": "Pendant un trajet en groupe, tu préfères…",
    "a": [
      "Discuter sans voir le temps passer",
      "Mettre de la musique et chanter",
      "Regarder le paysage tranquillement"
    ]
  },
  {
    "theme": "Évasion",
    "q": "Pour une journée loin du quotidien, tu choisirais…",
    "a": [
      "Un pique-nique au bord de l’eau",
      "Une promenade dans un joli village",
      "Une balade dans un coin de nature"
    ]
  },
  {
    "theme": "Évasion",
    "q": "Pour finir une journée de vacances ensemble, tu préfères…",
    "a": [
      "Un repas qui dure longtemps",
      "Une balade au coucher du soleil",
      "Une soirée jeux dans votre logement"
    ]
  },
  {
    "theme": "À table",
    "q": "Pour un repas partagé, tu choisis…",
    "a": [
      "Un brunch qui commence tard",
      "Un pique-nique improvisé",
      "Un dîner qui dure longtemps"
    ]
  },
  {
    "theme": "À table",
    "q": "Pour cuisiner ensemble, tu préfères…",
    "a": [
      "Refaire une recette connue",
      "Tester une recette jamais essayée",
      "Inventer avec ce qui reste"
    ]
  },
  {
    "theme": "À table",
    "q": "Si vous découvrez un restaurant ensemble, tu préfères…",
    "a": [
      "Choisir un plat que tu connais",
      "Goûter la spécialité du lieu",
      "Partager plusieurs plats à découvrir"
    ]
  },
  {
    "theme": "À table",
    "q": "Pour rendre un repas mémorable, tu miserais sur…",
    "a": [
      "Un lieu avec une belle ambiance",
      "Un plat qui rappelle un souvenir",
      "Une grande table pour discuter"
    ]
  },
  {
    "theme": "Petites habitudes",
    "q": "Si le programme change au dernier moment, tu préfères…",
    "a": [
      "Trouver vite une autre idée",
      "Laisser quelqu’un proposer un plan",
      "Attendre de voir ce qui vous tente"
    ]
  },
  {
    "theme": "Petites habitudes",
    "q": "Quand tu proposes une sortie, tu préfères…",
    "a": [
      "Envoyer une idée bien précise",
      "Demander d’abord les envies de chacun",
      "Donner rendez-vous et garder une surprise"
    ]
  },
  {
    "theme": "Petites habitudes",
    "q": "Quand une discussion passionne le groupe, tu as plutôt envie de…",
    "a": [
      "Raconter une expérience vécue",
      "Poser une question à quelqu’un",
      "Écouter les différentes versions"
    ]
  },
  {
    "theme": "Petites habitudes",
    "q": "Pour choisir un film ensemble, tu préfères…",
    "a": [
      "Revoir une valeur sûre",
      "Tenter une découverte",
      "Laisser le hasard décider entre trois idées"
    ]
  },
  {
    "theme": "Petites habitudes",
    "q": "Face à un choix qui divise le groupe, tu préfères…",
    "a": [
      "Défendre ton idée avec humour",
      "Chercher un compromis",
      "Écouter les arguments avant de trancher"
    ]
  },
  {
    "theme": "Surprises",
    "q": "Pour une petite surprise, tu préfères recevoir…",
    "a": [
      "Une attention préparée à l’avance",
      "Une invitation de dernière minute",
      "Un souvenir que quelqu’un a retrouvé"
    ]
  },
  {
    "theme": "Surprises",
    "q": "Pour faire plaisir à quelqu’un du groupe, tu préfères…",
    "a": [
      "Organiser un moment à deux",
      "Réunir plusieurs proches",
      "Préparer une attention personnalisée"
    ]
  },
  {
    "theme": "Surprises",
    "q": "Pour une journée dont tu ignores le programme, tu préfères savoir…",
    "a": [
      "Avec qui tu la passes",
      "Où tu vas",
      "Quel genre d’activité t’attend"
    ]
  },
  {
    "theme": "Défis légers",
    "q": "Pour animer une soirée, tu choisis…",
    "a": [
      "Faire deviner une anecdote",
      "Improviser un petit jeu en équipe",
      "Lancer un quiz sur les goûts du groupe"
    ]
  },
  {
    "theme": "Défis légers",
    "q": "Si le groupe invente une tradition, tu préférerais…",
    "a": [
      "Une photo à refaire à chaque rencontre",
      "Une chanson pour ouvrir la soirée",
      "Une question à poser à chaque fois"
    ]
  },
  {
    "theme": "Défis légers",
    "q": "Pour un mini-défi en groupe, tu préfères…",
    "a": [
      "Faire deviner un lieu par des indices",
      "Mimer un souvenir partagé",
      "Trouver ensemble une réponse improbable"
    ]
  },
  {
    "theme": "Choix du groupe",
    "q": "Si vous avez une heure libre ensemble, tu choisis…",
    "a": [
      "Aller marcher et discuter",
      "Vous poser autour d’un café",
      "Découvrir un endroit que vous ne connaissez pas"
    ]
  },
  {
    "theme": "Choix du groupe",
    "q": "Pour créer un nouveau souvenir ensemble, tu préfères…",
    "a": [
      "Essayer une activité pour la première fois",
      "Revisiter un lieu qui compte pour vous",
      "Organiser une rencontre sans programme"
    ]
  },
  {
    "theme": "Choix du groupe",
    "q": "Si chacun apporte quelque chose à la soirée, tu choisirais…",
    "a": [
      "Une musique à faire découvrir",
      "Un jeu à partager",
      "Une spécialité à goûter"
    ]
  }
];
  const prompts = ['Ça me rappelle…','La personne ici qui pourrait comprendre mon choix…','Avec cette porte, je me sentirais…','Un détail qui compte pour moi…'];
  const state = {phase:'home',players:[],scores:{},round:0,target:0,used:[],card:null,choices:[],votes:{},gage:false,scoredRound:0,lastScoreUpdate:null};
  const scoreStorageKey='la-porte-scores-cumules-v1';
  const scoreKey=name=>name.trim().normalize('NFKC').toLocaleLowerCase();
  const savedScores=Object.create(null);
  try { const stored=JSON.parse(localStorage.getItem(scoreStorageKey)||'{}'); if(stored && typeof stored==='object' && !Array.isArray(stored)) Object.entries(stored).forEach(([name,score])=>{if(Number.isSafeInteger(score)&&score>=0)savedScores[name]=score}); } catch (_) {}
  function rememberScores(){state.players.forEach(p=>{savedScores[scoreKey(p.name)]=state.scores[p.name]||0});try{localStorage.setItem(scoreStorageKey,JSON.stringify(savedScores))}catch(_){}}
  function restoreScores(){let stored={};try{stored=JSON.parse(localStorage.getItem(scoreStorageKey)||'{}')||{}}catch(_){}for(const p of state.players){const key=scoreKey(p.name);const value=stored[key];const fromStorage=Number.isSafeInteger(value)&&value>=0?value:0;const current=Number.isSafeInteger(state.scores[p.name])&&state.scores[p.name]>=0?state.scores[p.name]:0;state.scores[p.name]=Math.max(current,savedScores[key]||0,fromStorage);savedScores[key]=state.scores[p.name]}}
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const byColor = id => colors.find(c=>c.id===id)||colors[0];
  const avatar = (p, size='small') => `<span class="avatar-figure avatar-${size} avatar-art"><img src="./assets/${byColor(p.color).file}" alt="" draggable="false"></span>`;
  const person = p => `<span class="person-label">${avatar(p)}<span>${esc(p.name)}</span></span>`;
  const show = html => {document.body.classList.toggle('home-screen',state.phase==='home');const scoresButton=$('#scoresButton');scoresButton.hidden=state.round<1||['home','rules','setup','introduce'].includes(state.phase);scoresButton.disabled=false;screen.innerHTML=html;window.scrollTo({top:0,behavior:'instant'});};
  const toast = msg => {const e=$('#toast');e.textContent=msg;e.classList.add('show');clearTimeout(toast.id);toast.id=setTimeout(()=>e.classList.remove('show'),2500)};
  const summary = () => `<div class="prompt-card"><p class="eyebrow">${esc(state.card.theme || 'VOTRE SITUATION')}</p><h2>${esc(state.card.q)}</h2></div>`;
  const portrait = p => `<span class="player-portrait"><img src="./assets/${byColor(p.color).file}" alt="Personnage ${esc(byColor(p.color).name.toLowerCase())} de ${esc(p.name)}"></span>`;
  const roundMessage = (count,total,name) => total===1 ? (count===1 ? `Bien joué ! La porte choisie par ${name} a été devinée.` : `${name} a surpris son adversaire : sa porte n’a pas été trouvée !`) : count===total ? `Tout le monde a trouvé la porte choisie par ${name} ! Vous vous connaissez par cœur.` : count===0 ? `Personne n’a trouvé la porte choisie par ${name} ! Quelle surprise pour le groupe.` : `${name} a partagé le groupe : ${count} ${count===1?'joueur a':'joueurs ont'} trouvé sa porte sur ${total}.`;
  const resultBadge = (i, chosen) => i===state.target ? `<span class="result-badge result-target">À DEVINER · +${voters().filter(v=>state.votes[v]!==chosen).length} PT${voters().filter(v=>state.votes[v]!==chosen).length===1?'':'S'}</span>` : state.votes[i]===chosen ? '<span class="result-badge result-win">✓ GAGNANT · +1 PT</span>' : '<span class="result-badge result-miss">× PERDANT · 0 PT</span>';
  const doorVisual = (i, player=null) => `<span class="door-visual door-color-${i}" aria-hidden="true"><img class="door-frame" src="./assets/porte-rouge-fermee.png" alt=""><span class="door-aperture">${player?`<span class="door-character-crop"><img class="door-character peek-tone-${byColor(player.color).id}" src="./assets/personnage-apparition-rouge.png" alt="">${player.color==='red'?'':'<img class="door-character peek-face" src="./assets/personnage-apparition-rouge.png" alt="">'}</span>`:''}</span><img class="door-panel" src="./assets/porte-rouge-fermee.png" alt=""></span>`;
  const doorList = (attr) => `<div class="doors door-list-v3">${doors.map((d,i)=>{const preview=attr==='data-preview',tag=preview?'div':'button';return `<${tag} class="door-option door-v3${preview?' door-preview':''}" ${preview?'':`type="button" ${attr}="${i}"`}>${doorVisual(i)}<span class="door-num">PORTE ${d.name.toUpperCase()}</span><strong>${esc(state.card.a[i])}</strong></${tag}>`}).join('')}</div>`;
  function openSelectedDoor(button, action){if(button.dataset.opening)return;const container=button.closest('.door-list-v3');if(!container)return;container.querySelectorAll('button').forEach(b=>{b.disabled=true});$('#scoresButton').disabled=true;button.dataset.opening='true';button.classList.add('is-opening');setTimeout(()=>{if(screen.contains(button))action()},matchMedia('(prefers-reduced-motion: reduce)').matches?30:700)}

  function home(){
    state.phase='home';
    show(`<div class="panel hero"><p class="eyebrow">JEU DE SOIRÉE · 2 À 10 JOUEURS</p><h1>TROIS PORTES<br>TROIS SITUATIONS<br><em>DES AMIS</em></h1><p class="lead">Choisis ta porte. Discutez ensemble. Tes proches sauront-ils retrouver ton choix ?</p><div class="hero-scene"><button class="hero-art" id="heroDoor" type="button" aria-label="Ouvrir la porte et lancer une partie"><span class="door-atmosphere" aria-hidden="true"><span class="ghost-door ghost-door-top"><img src="./assets/porte-rouge-fermee.png" alt=""></span><span class="ghost-door ghost-door-bottom"><img src="./assets/porte-rouge-fermee.png" alt=""></span></span><span class="hero-door-object" aria-hidden="true"><img class="hero-door-base" src="./assets/porte-rouge-fermee.png" alt=""><span class="hero-door-dark"></span><span class="hero-peek" aria-hidden="true"><img src="./assets/personnage-apparition-rouge.png" alt=""></span><img class="hero-door-moving" src="./assets/porte-rouge-fermee.png" alt=""></span></button><div class="actions"><button class="btn btn-primary" id="start">LANCER</button><button class="btn btn-secondary" id="rules">RÈGLES</button></div></div><p class="fine">Un téléphone · 2 à 10 joueurs · Ensemble</p></div>`);
    $('#start').onclick=launch;$('#heroDoor').onclick=launch;$('#rules').onclick=rules;
  }
  function launch(){if($('#start').disabled)return;$('#start').disabled=true;$('#heroDoor').disabled=true;document.body.classList.add('door-flight');setTimeout(()=>{document.body.classList.remove('door-flight');setup(false)},matchMedia('(prefers-reduced-motion: reduce)').matches?30:2400)}
  function rules(){state.phase='rules';show(`<div class="panel"><p class="eyebrow">LES RÈGLES</p><h1 class="title">Trois portes.<br>Un choix secret.</h1><div class="rules-list"><div class="rule"><b>01</b><span>Découvrez une question et trois choix proches.</span></div><div class="rule"><b>02</b><span>Chacun choisit sa porte en secret sur le téléphone.</span></div><div class="rule"><b>03</b><span>Une personne est au centre : devinez sa porte en discutant et en lui posant des questions.</span></div><div class="rule"><b>04</b><span>Elle répond sincèrement, sans révéler son choix. Un indice personnel peut aider le groupe.</span></div><div class="rule"><b>05</b><span>Chacun vote en secret. Ouvrez sa porte, puis découvrez les choix du groupe : 1 point par bonne prédiction. La personne à deviner gagne 1 point par erreur des autres.</span></div></div><p class="fine">La personne au centre change à chaque manche. Les manches continuent sans limite. La personne à deviner change à chaque manche ; vous pouvez terminer depuis le tableau des scores.</p><div class="actions"><button class="btn btn-primary" id="ruleStart">Créer une partie →</button><button class="btn btn-secondary" id="ruleBack">Accueil</button></div></div>`);$('#ruleStart').onclick=()=>setup(false);$('#ruleBack').onclick=home}
  function setup(preserve){
    state.phase='setup'; if(!preserve){state.players=[];state.gage=false}
    show(`<div class="panel"><div class="section-head"><div><p class="eyebrow">CRÉER UNE PARTIE · 2 À 10 JOUEURS</p><h1 class="title">Qui joue ?</h1></div><span class="step">PRÉPARATION</span></div><p class="lead">Un prénom, une couleur, et le téléphone passe de main en main.</p><label class="field-label" for="playerInput">Ajoutez les prénoms</label><div class="input-row"><input id="playerInput" class="input" maxlength="18" placeholder="Ex. Camille" autocomplete="off"><button class="btn btn-secondary" id="add">Ajouter</button></div><div id="roster" class="v2-roster"></div><p class="fine">Six couleurs disponibles : elles peuvent être partagées. Le prénom identifie toujours chaque personne.</p><p class="fine">Les manches continuent jusqu’à ce que vous décidiez de terminer la partie.</p><div class="gage-opt"><label><input id="gages" type="checkbox"><span><strong>Mini-gage de fin</strong><small>Facultatif, bon enfant et remplaçable</small></span></label></div><button class="btn btn-primary wide" id="continue">Commencer la partie →</button></div>`);
    $('#gages').checked=state.gage;
    const add=()=>{const name=$('#playerInput').value.trim();if(!name)return;if(state.players.length>=10)return toast('10 joueurs maximum');if(state.players.some(p=>scoreKey(p.name)===scoreKey(name)))return toast('Choisissez des prénoms distincts');state.players.push({name,color:colors[state.players.length%colors.length].id});$('#playerInput').value='';roster();$('#playerInput').focus()};
    $('#add').onclick=add;$('#playerInput').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}};
    $('#continue').onclick=()=>{if(state.players.length<2)return toast('Ajoutez au moins 2 joueurs');state.gage=$('#gages').checked;state.scores=Object.create(null);state.players.forEach(p=>state.scores[p.name]=savedScores[scoreKey(p.name)]||0);state.round=0;state.scoredRound=0;state.lastScoreUpdate=null;state.used=[];nextRound()};roster();
  }
  function roster(){const box=$('#roster');box.innerHTML=state.players.length?state.players.map((p,i)=>`<div class="v2-player">${avatar(p,'small')}<span class="v2-player-name">${esc(p.name)}</span><label class="v2-color-label">Couleur <select data-color="${i}" aria-label="Couleur de ${esc(p.name)}">${colors.map(c=>`<option value="${c.id}" ${p.color===c.id?'selected':''}>${c.name}</option>`).join('')}</select></label><button class="v2-remove" data-remove="${i}" aria-label="Retirer ${esc(p.name)}">×</button></div>`).join(''):'<p class="fine">Les joueurs apparaîtront ici.</p>';box.querySelectorAll('[data-color]').forEach(e=>e.onchange=()=>{state.players[+e.dataset.color].color=e.value;roster()});box.querySelectorAll('[data-remove]').forEach(e=>e.onclick=()=>{state.players.splice(+e.dataset.remove,1);roster()})}
  function pickCard(){if(state.used.length===cards.length)state.used=[];const remaining=cards.map((_,i)=>i).filter(i=>!state.used.includes(i));const index=remaining[Math.floor(Math.random()*remaining.length)];state.used.push(index);return cards[index]}
  function nextRound(){restoreScores();state.target=state.round%state.players.length;state.round++;state.card=pickCard();state.choices=Array(state.players.length).fill(null);state.votes={};cardScreen()}
  function cardScreen(){state.phase='card';show(`<div class="panel"><div class="round-top"><span class="round-count">MANCHE ${state.round}</span><span class="tag">LA QUESTION</span></div><p class="eyebrow">À LIRE ENSEMBLE</p><h1 class="title">Trois portes.<br>Un choix.</h1>${summary()}${doorList('data-preview')}<p class="fine">Tout le monde découvre les mêmes portes. Ensuite, chacun choisit en secret.</p><div class="actions"><button class="btn btn-primary" id="choose">C’est parti →</button><button class="btn btn-secondary" id="newCard">Autre carte</button><button class="btn btn-quiet" id="custom">Créer notre question</button></div></div>`);$('#choose').onclick=()=>passChoice(0);$('#newCard').onclick=()=>{state.card=pickCard();cardScreen()};$('#custom').onclick=customCard}
  function customCard(){state.phase='custom';show(`<div class="panel"><p class="eyebrow">VOTRE CARTE</p><h1 class="title">Votre situation.</h1><p class="lead">Une question et trois choix proches, liés à votre groupe.</p><label class="field-label" for="customQ">La question</label><textarea class="input situation-input" id="customQ" maxlength="150" placeholder="Pour notre prochaine soirée, tu choisis…"></textarea><div class="custom-doors">${doors.map((d,i)=>`<label class="custom-door"><span>PORTE ${d.name.toUpperCase()}</span><input class="input" id="custom${i}" maxlength="90" placeholder="Une proposition"></label>`).join('')}</div><div class="actions"><button class="btn btn-primary" id="save">Utiliser cette carte →</button><button class="btn btn-secondary" id="cancel">Retour</button></div></div>`);$('#save').onclick=()=>{const q=$('#customQ').value.trim(),a=doors.map((_,i)=>$(`#custom${i}`).value.trim());if(q.length<5||a.some(x=>x.length<3))return toast('Complétez la question et les trois choix');state.card={theme:'Votre situation',q,a};cardScreen()};$('#cancel').onclick=cardScreen}
  function passChoice(i){if(i>=state.players.length)return introduceTarget();state.phase='handoff';const p=state.players[i];show(`<div class="panel center"><p class="eyebrow">CHOIX SECRET · ${i+1} / ${state.players.length}</p><div class="handoff-avatar">${avatar(p,'large')}</div><h1 class="title">À toi,<br>${esc(p.name)}.</h1><p class="lead">Prends le téléphone et choisis ta porte sans la montrer aux autres.</p><button class="btn btn-primary" id="ready">Je suis prêt·e →</button></div>`);$('#ready').onclick=()=>choose(i)}
  function choose(i){state.phase='choose';show(`<div class="panel"><div class="round-top"><span class="round-count">LE CHOIX DE ${esc(state.players[i].name.toUpperCase())}</span><span class="tag">SECRET</span></div>${summary()}<p class="door-instruction">Touche la porte qui te ressemble.</p>${doorList('data-choice')}<p class="hint">Les autres ne regardent pas encore.</p></div>`);document.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>openSelectedDoor(b,()=>{state.choices[i]=+b.dataset.choice;passChoice(i+1)}))}
  function introduceTarget(){state.phase='introduce';const p=state.players[state.target];show(`<div class="panel center target-intro"><p class="eyebrow">CETTE MANCHE, ON DEVINE…</p><div class="target-door-opening">${doorVisual(0,p)}</div><h1 class="title">${esc(p.name)} !</h1><p class="lead">Son choix est encore secret. Quelle porte a-t-il ou elle choisie ?</p><button class="btn btn-quiet" id="skipIntro">Passer l’animation →</button></div>`);const intro=$('.target-intro');const go=()=>{if(state.phase==='introduce'&&screen.contains(intro))debate()};$('#skipIntro').onclick=go;setTimeout(go,matchMedia('(prefers-reduced-motion: reduce)').matches?30:2700)}
  function debate(){state.phase='debate';const p=state.players[state.target];show(`<div class="panel"><div class="round-top"><span class="round-count">MANCHE ${state.round}</span><span class="tag">DÉBAT</span></div><div class="debate-target">${portrait(p)}<div><p class="eyebrow">CETTE MANCHE, ON DEVINE</p><h1 class="title">${esc(p.name)}</h1></div></div><p class="debate-question">Quelle porte a choisi ${esc(p.name)} ?</p>${summary()}<div class="v2-options">${doors.map((d,i)=>`<div><span class="v2-dot v2-dot-${i}"></span><span><small>PORTE ${d.name.toUpperCase()}</small><strong>${esc(state.card.a[i])}</strong></span></div>`).join('')}</div><div class="note"><strong>À vous de jouer.</strong> Discutez librement, partagez vos hypothèses et posez vos questions à ${esc(p.name)}. Chacun garde sa porte secrète ; ${esc(p.name)} répond sincèrement sans révéler son choix.</div><details class="clue-help"><summary>Besoin d’un indice ?</summary><p>${esc(p.name)} peut partager une raison personnelle ou un souvenir : <strong>« ${prompts[(state.round-1)%prompts.length]} »</strong></p><p>Réponds sincèrement sans nommer ta porte.</p></details><button class="btn btn-primary wide" id="vote">On passe aux votes →</button></div>`);$('#vote').onclick=()=>passVote(0)}
  function voters(){return state.players.map((_,i)=>i).filter(i=>i!==state.target)}
  function passVote(n){const all=voters();if(n>=all.length)return reveal();state.phase='pass-vote';const p=state.players[all[n]],target=state.players[state.target];show(`<div class="panel center"><p class="eyebrow">VOTE SECRET · ${n+1} / ${all.length}</p><div class="handoff-avatar">${avatar(p,'large')}</div><h1 class="title">À toi,<br>${esc(p.name)}.</h1><p class="lead">Quelle porte ${esc(target.name)} a-t-il ou elle choisie ? Prends le téléphone sans montrer ton vote.</p><button class="btn btn-primary" id="ready">Je vote →</button></div>`);$('#ready').onclick=()=>vote(n,all[n])}
  function vote(n,i){state.phase='vote';show(`<div class="panel"><div class="round-top"><span class="round-count">LE VOTE DE ${esc(state.players[i].name.toUpperCase())}</span><span class="tag">SECRET</span></div>${summary()}<p class="door-instruction">Quelle porte a choisi ${esc(state.players[state.target].name)} ?</p>${doorList('data-vote')}</div>`);document.querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>openSelectedDoor(b,()=>{state.votes[i]=+b.dataset.vote;passVote(n+1)}))}
  function recordRoundScores(){const chosen=state.choices[state.target];const all=voters();if(!Number.isInteger(chosen)||all.some(i=>!Number.isInteger(state.votes[i])))throw new Error('Résultat de manche incomplet');const winners=all.filter(i=>state.votes[i]===chosen);if(state.scoredRound!==state.round){winners.forEach(i=>{const name=state.players[i].name;state.scores[name]=(state.scores[name]||0)+1});const targetName=state.players[state.target].name;state.scores[targetName]=(state.scores[targetName]||0)+(all.length-winners.length);state.scoredRound=state.round;state.lastScoreUpdate={round:state.round,correct:winners.length,total:all.length,target:state.players[state.target].name};rememberScores()}return winners}
  function reveal(){state.phase='reveal';const chosen=state.choices[state.target],p=state.players[state.target];const winners=recordRoundScores();show(`<div class="panel"><div class="round-top"><span class="round-count">MANCHE ${state.round}</span><span class="tag">SA PORTE</span></div><div class="reveal reveal-door reveal-door-${chosen}"><p class="eyebrow">${esc(p.name)} A CHOISI LA PORTE ${doors[chosen].name.toUpperCase()}</p><h2>${esc(state.card.a[chosen])}</h2><p>${esc(p.name)}, raconte-nous pourquoi !</p></div><div class="round-message ${winners.length===0?'round-message-surprise':''}">${esc(roundMessage(winners.length,voters().length,p.name))}</div><p class="field-label">RÉSULTAT DE LA MANCHE</p><div class="result-list">${state.players.map((player,i)=>`<div class="result-row player-tone-${player.color}">${person(player)}<div class="result-detail">${resultBadge(i,chosen)}<small>${i===state.target?'1 point par erreur des autres':`A voté : porte ${doors[state.votes[i]].name}`}</small></div></div>`).join('')}</div><p class="fine">${esc(p.name)} ne vote pas : chaque mauvaise prédiction lui rapporte 1 point.</p><button class="btn btn-primary wide" id="groupReveal">Découvrir les portes du groupe →</button></div>`);$('#groupReveal').onclick=revealGroup}
  function revealGroup(){state.phase='reveal-group';const chosen=state.choices[state.target],p=state.players[state.target],correct=voters().filter(i=>state.votes[i]===chosen).length;show(`<div class="panel"><div class="round-top"><span class="round-count">MANCHE ${state.round}</span><span class="tag">LE GROUPE</span></div><p class="eyebrow">MAINTENANT, À VOUS</p><h1 class="title">Et vos portes ?</h1><p class="lead">Qui a fait le même choix que ${esc(p.name)} ?</p><div class="round-message ${correct===0?'round-message-surprise':''}">${esc(roundMessage(correct,voters().length,p.name))}</div>${summary()}<div class="result-list">${state.players.map((player,i)=>`<div class="result-row result-row-group player-tone-${player.color}"><div class="result-player">${person(player)}<span class="v2-answer"><span class="v2-dot v2-dot-${state.choices[i]}"></span>${esc(doors[state.choices[i]].name)} · ${esc(state.card.a[state.choices[i]])}${i!==state.target&&state.choices[i]===chosen?' · même choix':''}</span></div><div class="result-detail">${resultBadge(i,chosen)}</div></div>`).join('')}</div><p class="fine">Une bonne prédiction rapporte 1 point au joueur. Chaque erreur rapporte 1 point à la personne à deviner. Choisir la même porte ne rapporte pas de point.</p><button class="btn btn-primary wide" id="next">Manche suivante →</button></div>`);$('#next').onclick=nextRound}
  function finish(){state.phase='finish';const ranking=state.players.map(p=>({p,score:state.scores[p.name]})).sort((a,b)=>b.score-a.score);const best=ranking[0].score, winners=ranking.filter(x=>x.score===best).map(x=>x.p.name);const tied=winners.length>1;const gage=state.gage?`<div class="note" id="gage"><strong>Mini-gage facultatif :</strong> racontez la partie comme une bande-annonce de cinéma ! <button class="btn btn-quiet" id="passGage">Passer</button></div>`:'';show(`<div class="panel"><div class="result-hero"><p class="eyebrow">PARTIE TERMINÉE</p><h1 class="title">${tied?'Égalité !':'Victoire !'}</h1><p class="lead">${esc(winners.join(' & '))} · ${best} point${best===1?'':'s'}</p></div><p class="field-label">CLASSEMENT CUMULÉ</p><div class="result-list">${ranking.map(x=>`<div class="result-row player-tone-${x.p.color}">${person(x.p)}<div class="result-detail"><span class="result-badge ${x.score===best?'result-win':'result-miss'}">${x.score===best?(tied?'GAGNANT · EX ÆQUO':'GAGNANT'):'PERDANT'}</span><strong>${x.score} pt${x.score===1?'':'s'}</strong></div></div>`).join('')}</div>${gage}<div class="actions v2-spaced"><button class="btn btn-primary" id="again">Nouvelle partie</button><button class="btn btn-secondary" id="share">Partager les scores ↗</button></div></div>`);$('#again').onclick=()=>setup(true);if($('#passGage'))$('#passGage').onclick=()=>$('#gage').remove();$('#share').onclick=async()=>{const text='LA PORTE — '+ranking.map(x=>`${x.p.name} : ${x.score}`).join(' · ');try{if(navigator.share)await navigator.share({title:'La Porte',text});else if(navigator.clipboard){await navigator.clipboard.writeText(text);toast('Scores copiés !')}else toast('Partage indisponible')}catch(e){if(e.name!=='AbortError')toast('Partage indisponible')}}}
  function showScores(){
    if($('#scoresDialog')||!state.players.length)return;
    const ranking=state.players.map(p=>({p,score:state.scores[p.name]||0})).sort((a,b)=>b.score-a.score);
    const completed=state.scoredRound;
    const update=state.lastScoreUpdate;
    const detail=update?`Manche ${update.round} : ${update.correct} bonne${update.correct===1?'':'s'} prédiction${update.correct===1?'':'s'} · ${update.total-update.correct} point${update.total-update.correct===1?'':'s'} pour ${update.target} grâce aux erreurs.`:'Les points seront ajoutés après la révélation des votes.';
    const dialog=document.createElement('dialog');dialog.id='scoresDialog';dialog.className='scores-dialog';dialog.setAttribute('aria-labelledby','scoresTitle');dialog.setAttribute('aria-describedby','scoresDescription');
    dialog.innerHTML=`<div class="scores-sheet"><div class="scores-header"><div><p class="eyebrow">${state.phase==='finish'?'PARTIE TERMINÉE':'PARTIE EN COURS'}</p><h2 id="scoresTitle">Scores cumulés</h2></div><button type="button" class="scores-close" id="closeScores" aria-label="Fermer les scores et revenir à la partie">×</button></div><p class="scores-description" id="scoresDescription">${completed} résultat${completed===1?'':'s'} comptabilisé${completed===1?'':'s'} · 1 point par bonne prédiction ou par erreur déjouée. Scores conservés sur ce navigateur.</p><p class="scores-update">${esc(detail)}</p><div class="scores-list">${ranking.map(x=>{const rank=1+ranking.filter(other=>other.score>x.score).length;return `<div class="scores-entry player-tone-${x.p.color}"><span class="scores-rank">${rank}</span>${person(x.p)}<strong>${x.score}<small> pt${x.score===1?'':'s'}</small></strong></div>`}).join('')}</div><button type="button" class="btn btn-primary wide" id="resumeScores">Revenir à la partie →</button>${state.phase==='finish'?'':'<button type="button" class="btn btn-quiet wide end-game" id="endGame">Terminer la partie</button>'}</div>`;
    document.body.appendChild(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.querySelector('#closeScores').onclick=()=>dialog.close();dialog.querySelector('#resumeScores').onclick=()=>dialog.close();const endGame=dialog.querySelector('#endGame');if(endGame)endGame.onclick=()=>{dialog.close();finish()};dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.showModal();
  }
  $('#scoresButton').onclick=showScores;
  $('#homeLink').onclick=e=>{e.preventDefault();const link=$('#homeLink');if(link.classList.contains('brand-opening'))return;link.classList.add('brand-opening');setTimeout(()=>{if(state.phase!=='home')home();link.classList.remove('brand-opening')},520)};
  home();
  if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));
})();
