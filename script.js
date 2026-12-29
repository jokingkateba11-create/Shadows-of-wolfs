"use strict";

/* =========================================================
   SHADOWS — VERSION RECONSTRUITE
   Un seul téléphone, informations privées et phases guidées.
========================================================= */

const ROLES = [
  {name:"Souverain",camp:"Ordre",power:"Une fois par partie, peut imposer un nouveau vote après une égalité.",mission:"Faire adopter deux décisions favorables à l'Ordre.",type:"revote"},
  {name:"Détective",camp:"Ordre",power:"Enquêter sur un joueur et obtenir son affiliation.",mission:"Identifier correctement deux joueurs de camps opposés.",type:"camp"},
  {name:"Gardien",camp:"Ordre",power:"Protéger un joueur contre une action hostile pendant cette manche.",mission:"Protéger deux joueurs différents.",type:"protect"},
  {name:"Docteur",camp:"Ordre",power:"Choisir un joueur à protéger contre l'exclusion de ce tour.",mission:"Sauver un joueur qui devait être éliminé.",type:"save"},
  {name:"Stratège",camp:"Ordre",power:"Consulter un indice privé sur la répartition des camps.",mission:"Aider à prendre deux décisions stratégiques.",type:"hint"},
  {name:"Diplomate",camp:"Ordre",power:"Proposer un pacte symbolique à un joueur.",mission:"Nouer deux accords avec deux joueurs différents.",type:"pact"},
  {name:"Maître des Ombres",camp:"Ombres",power:"Brouiller une enquête menée contre un joueur de ton choix.",mission:"Faire échouer deux enquêtes.",type:"mislead"},
  {name:"Espion",camp:"Ombres",power:"Consulter secrètement le camp d'un joueur.",mission:"Obtenir des informations sur deux adversaires.",type:"camp"},
  {name:"Manipulateur",camp:"Ombres",power:"Désigner un joueur dont le vote sera neutralisé ce tour.",mission:"Perturber deux décisions collectives.",type:"silenceVote"},
  {name:"Saboteur",camp:"Ombres",power:"Bloquer l'action d'un joueur pendant cette manche.",mission:"Faire échouer deux actions importantes.",type:"block"},
  {name:"Contrebandier",camp:"Ombres",power:"Tenter de prendre un point d'influence à un joueur.",mission:"Effectuer deux opérations avantageuses.",type:"steal"},
  {name:"Agent Double",camp:"Ombres",power:"Se faire passer pour un membre de l'Ordre lors d'une enquête sur toi.",mission:"Gagner la confiance d'un membre de l'Ordre.",type:"disguise"},
  {name:"Grand Architecte",camp:"Cercle",power:"Consulter secrètement un objectif collectif du jeu.",mission:"Faire adopter une décision favorable au Cercle.",type:"secret"},
  {name:"Oracle",camp:"Cercle",power:"Recevoir un présage aléatoire sur le prochain vote.",mission:"Transmettre un indice à un joueur extérieur au Cercle.",type:"omen"},
  {name:"Banquier",camp:"Cercle",power:"Transférer un point d'influence à un autre joueur.",mission:"Accumuler trois points d'influence supplémentaires.",type:"transfer"},
  {name:"Juge",camp:"Cercle",power:"Marquer une décision pour demander une seconde délibération si le vote est contesté.",mission:"Faire renverser une décision collective.",type:"revote"},
  {name:"Reine des Secrets",camp:"Cercle",power:"Consulter la liste des pactes enregistrés.",mission:"Former deux alliances avec deux joueurs différents.",type:"pacts"},
  {name:"Inventeur",camp:"Cercle",power:"Créer un jeton spécial utilisable comme preuve lors de la discussion.",mission:"Créer un jeton et le faire utiliser.",type:"token"},
  {name:"Sage",camp:"Veilleurs",power:"Consulter un indice sur une action déjà effectuée.",mission:"Découvrir l'identité de deux joueurs.",type:"history"},
  {name:"Archiviste",camp:"Veilleurs",power:"Consulter le résumé d'une action passée.",mission:"Reconstruire deux événements passés.",type:"history"},
  {name:"Corbeau",camp:"Veilleurs",power:"Demander si un joueur appartient aux Ombres.",mission:"Découvrir un membre des Ombres.",type:"isShadow"},
  {name:"Alchimiste",camp:"Veilleurs",power:"Obtenir un indice aléatoire sur un joueur choisi.",mission:"Utiliser deux indices différents.",type:"clue"},
  {name:"Gardien du Temps",camp:"Veilleurs",power:"Accorder symboliquement 30 secondes supplémentaires à la discussion.",mission:"Terminer une manche sans exclusion.",type:"time"},
  {name:"Voyant",camp:"Veilleurs",power:"Voir le rôle exact d'un joueur choisi. Le résultat reste privé.",mission:"Identifier une menace et faire reconnaître son auteur.",type:"role"},
  {name:"Mercenaire",camp:"Indépendants",power:"Choisir un contrat secret parmi deux objectifs simples.",mission:"Accomplir deux contrats.",type:"contract"},
  {name:"Bouffon",camp:"Indépendants",power:"Désigner secrètement un joueur comme suspect pour la discussion.",mission:"Être désigné suspect sans être exclu.",type:"suspect"},
  {name:"Collectionneur",camp:"Indépendants",power:"Découvrir une information secrète sur un objet fictif de la partie.",mission:"Compléter une collection.",type:"collect"},
  {name:"Fantôme",camp:"Indépendants",power:"Rendre ton action anonyme dans le rapport public.",mission:"Rester actif sans être identifié.",type:"ghost"},
  {name:"Prophète",camp:"Indépendants",power:"Faire une prédiction secrète sur le prochain vote.",mission:"Voir sa prédiction se réaliser.",type:"predict"},
  {name:"Voleur",camp:"Indépendants",power:"Tenter de voler un point d'influence à un joueur.",mission:"Obtenir deux biens appartenant à des joueurs différents.",type:"steal"}
];

const $ = id => document.getElementById(id);
const screen = $("screen");
let game = null;

const shuffle = arr => [...arr].sort(() => Math.random() - .5);
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const alivePlayers = () => game.players.filter(p => p.alive);
const playerById = id => game.players.find(p => p.id === id);
const roleByName = name => ROLES.find(r => r.name === name);
const updateStatus = text => $("topStatus").textContent = text.toUpperCase();

function render(html) {
  screen.innerHTML = html;
  screen.scrollTop = 0;
}
function panel(kicker,title,body) {
  return `<div class="panel"><p class="eyebrow">${kicker}</p><h2>${title}</h2>${body}</div>`;
}
function save() {
  try { localStorage.setItem("shadows_zero_save", JSON.stringify(game)); } catch(e) {}
}
function startSetup() {
  updateStatus("Configuration");
  render(panel("NOUVELLE PARTIE","Combien êtes-vous ?",`
    <p>SHADOWS se joue de 5 à 20 joueurs sur un seul téléphone. Entre le nombre de participants : les champs de noms seront créés automatiquement.</p>
    <div class="form-row"><label for="playerCount">Nombre de joueurs</label><input id="playerCount" type="number" min="5" max="20" value="6"></div>
    <div id="nameFields" class="player-inputs"></div>
    <div class="actions"><button class="primary-btn" id="createPlayers">Valider les joueurs →</button><button class="secondary-btn" id="backHome">Retour</button></div>
    <p class="message-line" id="setupError"></p>
  `));
  const countInput = $("playerCount");
  const fields = $("nameFields");
  const drawFields = () => {
    const n = Math.max(0, Math.min(20, Number(countInput.value || 0)));
    fields.innerHTML = Array.from({length:n},(_,i)=>`<div class="player-field"><label for="player${i}">Joueur ${i+1}</label><input id="player${i}" maxlength="24" placeholder="Nom du joueur ${i+1}"></div>`).join("");
  };
  countInput.addEventListener("input",drawFields);
  drawFields();
  $("backHome").onclick = home;
  $("createPlayers").onclick = () => {
    const n = Number(countInput.value);
    if (!Number.isInteger(n) || n < 5 || n > 20) { $("setupError").textContent = "Choisis un nombre entre 5 et 20."; return; }
    const names = Array.from({length:n},(_,i)=>$(`player${i}`).value.trim());
    if (names.some(x=>!x)) { $("setupError").textContent = "Remplis le nom de chaque joueur."; return; }
    if (new Set(names.map(x=>x.toLocaleLowerCase())).size !== names.length) { $("setupError").textContent = "Chaque joueur doit avoir un nom différent."; return; }
    createGame(names);
  };
}

function createGame(names) {
  // Un rôle de chaque camp au minimum, puis rôles complémentaires sans doublons.
  const camps = ["Ordre","Ombres","Cercle","Veilleurs","Indépendants"];
  const chosen = camps.map(c=>shuffle(ROLES.filter(r=>r.camp===c))[0]);
  const remaining = shuffle(ROLES.filter(r=>!chosen.includes(r)));
  const selected = shuffle([...chosen,...remaining.slice(0,names.length-5)]);
  game = {
    players: names.map((name,i)=>({id:i+1,name,role:selected[i],alive:true,influence:2,protected:false,blocked:false})),
    phase:"roles", index:0, actionIndex:0, voteIndex:0,
    actions:[], report:[], votes:[], pacts:[], tokens:[],
    protections:[], saved:false, round:1, lastExcluded:null,
    privateResults:{}, voteTarget:null, ended:false
  };
  save();
  showRolePass();
}

function passCard(player, title, text, buttonText, callback, progressText="") {
  render(panel("TRANSMISSION SÉCURISÉE",title,`
    <div class="center"><div class="sigil">✦</div><div class="big-name">${escapeHTML(player.name)}</div><p>${text}</p>
      <div class="notice">Assure-toi que seul ce joueur regarde l'écran. Les autres doivent détourner les yeux.</div>
      <div class="actions"><button class="primary-btn" id="confirmPass">${buttonText} →</button></div>
      ${progressText ? `<p class="message-line">${progressText}</p>` : ""}
    </div>
  `));
  $("confirmPass").onclick = callback;
}

function showRolePass() {
  updateStatus("Distribution des rôles");
  if (game.index >= game.players.length) { game.phase="actions"; game.actionIndex=0; save(); showActionPass(); return; }
  const p = game.players[game.index];
  passCard(p,"Passe le téléphone",`Passe le téléphone à <b>${escapeHTML(p.name)}</b>. Son rôle ne sera affiché qu'après sa confirmation.`, "C'est moi", showPrivateRole, `Joueur ${game.index+1} sur ${game.players.length}`);
}
function showPrivateRole() {
  const p = game.players[game.index];
  render(panel("IDENTITÉ CONFIDENTIELLE","Ton personnage",`
    <div class="role-card">
      <span class="camp-tag">${escapeHTML(p.role.camp)}</span>
      <h3>${escapeHTML(p.role.name)}</h3>
      <div class="secret-box"><b>TON POUVOIR</b><p>${escapeHTML(p.role.power)}</p></div>
      <div class="secret-box"><b>TA MISSION</b><p>${escapeHTML(p.role.mission)}</p></div>
      <div class="secret-box"><b>INFLUENCE</b><p>2 points</p></div>
    </div>
    <div class="notice">Ne révèle pas ton rôle. Mémorise ton pouvoir et ta mission, puis masque l'écran avant de rendre le téléphone.</div>
    <button class="primary-btn" id="hideRole">Masquer mon rôle et continuer →</button>
    <div class="progress"><span style="width:${((game.index+1)/game.players.length)*100}%"></span></div>
  `));
  $("hideRole").onclick = () => { game.index++; save(); showRolePass(); };
}

function showActionPass() {
  updateStatus("Actions secrètes");
  if (game.actionIndex >= game.players.length) { resolveActions(); return; }
  const p = game.players[game.actionIndex];
  if (!p.alive) { game.actionIndex++; showActionPass(); return; }
  if (p.blocked) {
    game.actions.push({actorId:p.id,role:p.role.name,type:"skip",blocked:true,targetId:null});
    game.privateResults[p.id] = "Ton action a été bloquée par un pouvoir adverse.";
    game.actionIndex++; save(); showActionPass(); return;
  }
  passCard(p,"À ton tour d'agir",`Passe le téléphone à <b>${escapeHTML(p.name)}</b>. Appuie sur « C'est moi » pour accéder à ton action secrète.`, "C'est moi", showActionForm, `Action ${game.actionIndex+1} sur ${game.players.length}`);
}
function targetOptions(actor, includeSelf=false) {
  return game.players.filter(p=>p.alive && (includeSelf || p.id!==actor.id)).map(p=>`<option value="${p.id}">${escapeHTML(p.name)}</option>`).join("");
}
function showActionForm() {
  const p = game.players[game.actionIndex];
  const type = p.role.type;
  const needsTarget = ["camp","protect","save","mislead","silenceVote","block","steal","transfer","pact","isShadow","clue","role","suspect"].includes(type);
  let extra = "";
  if (needsTarget) {
    const choices = type === "block"
      ? game.players.filter(x=>x.alive && x.id!==p.id && !game.actions.some(a=>a.actorId===x.id)).map(x=>`<option value="${x.id}">${escapeHTML(x.name)}</option>`).join("")
      : targetOptions(p, type==="protect" || type==="save");
    extra = `<div class="form-row"><label for="actionTarget">Choisis un joueur</label><select id="actionTarget">${choices}</select></div>`;
  }
  if (type==="predict") extra = `<div class="form-row"><label for="prediction">Ta prédiction</label><select id="prediction"><option value="Ombres">Les Ombres seront visées</option><option value="Ordre">L'Ordre sera visé</option><option value="egalite">Il y aura égalité</option></select></div>`;
  const actionText = {
    role:"Le rôle exact sera révélé uniquement sur ton écran.",
    camp:"Tu verras le camp de la personne choisie.",
    block:"L'action de cette personne sera bloquée pour cette manche.",
    protect:"Cette personne sera protégée contre un effet hostile.",
    save:"Cette personne sera protégée contre l'exclusion du vote.",
    steal:"Tu tenteras de lui prendre un point d'influence.",
    transfer:"Tu lui donneras un point d'influence si tu en possèdes.",
    pact:"Un pacte symbolique sera enregistré.",
    isShadow:"Tu sauras si cette personne appartient aux Ombres.",
    clue:"Tu recevras un indice limité sur cette personne.",
    mislead:"Une enquête sur cette personne pourra être brouillée.",
    silenceVote:"Son vote sera neutralisé.",
    suspect:"Cette personne sera signalée comme suspecte dans la discussion."
  }[type] || "Ton pouvoir spécial sera appliqué.";
  render(panel("ACTION CONFIDENTIELLE",escapeHTML(p.role.name),`
    <p>${escapeHTML(p.role.power)}</p>
    ${extra}
    <div class="notice">${escapeHTML(actionText)}</div>
    <div class="actions"><button class="primary-btn" id="validateAction">Valider mon action →</button><button class="secondary-btn" id="skipAction">Ne pas utiliser mon pouvoir</button></div>
  `));
  $("validateAction").onclick = () => {
    const targetId = $("actionTarget") ? Number($("actionTarget").value) : null;
    const target = targetId ? playerById(targetId) : null;
    const data = {actorId:p.id, role:p.role.name, type, targetId, targetRole:target?.role.name || null, prediction:$("prediction")?.value || null};
    game.actions.push(data);
    const result = resolvePrivateAction(p,data);
    game.privateResults[p.id] = result;
    save();
    showActionReceipt(p,result);
  };
  $("skipAction").onclick = () => {
    game.actions.push({actorId:p.id,role:p.role.name,type:"skip",targetId:null});
    game.privateResults[p.id] = "Tu as choisi de ne pas utiliser ton pouvoir.";
    save();
    showActionReceipt(p,game.privateResults[p.id]);
  };
}
function resolvePrivateAction(actor,a) {
  const target = a.targetId ? playerById(a.targetId) : null;
  if (a.type==="role") return target ? `Le rôle de ${target.name} est : ${target.role.name}. Garde cette information secrète.` : "Aucune cible disponible.";
  if (a.type==="camp") {
    if (!target) return "Aucune cible disponible.";
    if (target.role.type==="disguise") return `${target.name} semble appartenir à l'Ordre.`;
    return `${target.name} appartient au camp : ${target.role.camp}.`;
  }
  if (a.type==="isShadow") return target ? (target.role.camp==="Ombres" ? "Oui, cette personne appartient aux Ombres." : "Non, cette personne n'appartient pas aux Ombres.") : "Aucune cible.";
  if (a.type==="clue") return target ? `Indice : ${target.role.camp==="Ombres" ? "cette personne cache une affiliation hostile." : "aucune preuve d'affiliation aux Ombres."}` : "Aucune cible.";
  if (a.type==="hint") {
    const counts = {};
    alivePlayers().forEach(x=>counts[x.role.camp]=(counts[x.role.camp]||0)+1);
    return `Répartition encore en jeu : ${Object.entries(counts).map(([k,v])=>`${k} : ${v}`).join(" • ")}.`;
  }
  if (a.type==="omen") return `Présage : ${shuffle(["une accusation inattendue pourrait changer le vote","un joueur discret pourrait devenir central","la discussion pourrait être divisée","un vote serré est possible"])[0]}.`;
  if (a.type==="secret") return "Objectif confidentiel : découvrir les intentions des autres camps et influencer la décision collective.";
  if (a.type==="history") return game.actions.length>1 ? `Dernière action enregistrée : ${game.actions[game.actions.length-2].role}.` : "Aucune action précédente à consulter.";
  if (a.type==="pacts") return game.pacts.length ? game.pacts.map(x=>x.join(" et ")).join(" ; ") : "Aucun pacte enregistré.";
  if (a.type==="time") return "La discussion bénéficie de 30 secondes supplémentaires.";
  if (a.type==="contract") return "Contrat secret accepté : reste actif jusqu'à la fin du prochain vote.";
  if (a.type==="collect") return `Objet secret découvert : ${shuffle(["Sceau ancien","Clé noire","Cristal de veille"])[0]}.`;
  if (a.type==="token") { game.tokens.push(actor.name); return "Tu as créé un jeton spécial de preuve."; }
  if (a.type==="predict") return `Ta prédiction secrète est enregistrée : ${a.prediction}.`;
  if (a.type==="ghost") return "Ton action sera décrite sans mentionner ton rôle dans le rapport public.";
  if (a.type==="revote") return "Ton pouvoir de seconde délibération est prêt si une égalité survient.";
  if (a.type==="disguise") return "Ton affiliation sera présentée comme l'Ordre lors des enquêtes compatibles.";
  if (a.type==="protect" && target) { target.protected=true; return `${target.name} est protégé pour cette manche.`; }
  if (a.type==="save" && target) { target.protected=true; return `${target.name} est protégé contre l'exclusion de ce tour.`; }
  if (a.type==="block" && target) { target.blocked=true; return `L'action de ${target.name} est neutralisée pour cette manche.`; }
  if (a.type==="mislead" && target) { target.mislead=true; return `Les enquêtes concernant ${target.name} seront brouillées.`; }
  if (a.type==="silenceVote" && target) { target.voteMuted=true; return `Le vote de ${target.name} sera neutralisé.`; }
  if (a.type==="pact" && target) { game.pacts.push([actor.name,target.name]); return `Un pacte symbolique est enregistré avec ${target.name}.`; }
  if ((a.type==="steal" || a.type==="transfer") && target) {
    if (a.type==="transfer") {
      if (actor.influence<1) return "Tu n'as pas assez d'influence pour transférer un point.";
      actor.influence--; target.influence++; return `Un point d'influence a été transféré à ${target.name}.`;
    }
    if (target.influence<1) return "Cette personne n'a aucun point d'influence à voler.";
    target.influence--; actor.influence++; return "Tu as obtenu un point d'influence.";
  }
  if (a.type==="suspect" && target) { target.suspected=true; return `${target.name} sera désigné comme suspect pendant la discussion.`; }
  return "Ton pouvoir a été enregistré.";
}
function showActionReceipt(p,result) {
  render(panel("ACTION ENREGISTRÉE","Écran privé",`
    <div class="result-box"><h3>Résultat confidentiel</h3><p>${escapeHTML(result)}</p></div>
    <div class="notice">Ne montre pas ce résultat aux autres joueurs. Masque l'écran avant de passer le téléphone.</div>
    <button class="primary-btn" id="finishAction">Masquer et passer le téléphone →</button>
  `));
  $("finishAction").onclick = () => { game.actionIndex++; save(); showActionPass(); };
}

function resolveActions() {
  // Les blocages sont appliqués après collecte des actions, indépendamment de l'ordre de passage.
  game.actions.forEach(a=>{
    if (a.type==="block" && a.targetId) {
      const target = playerById(a.targetId);
      if (target) {
        const blockedAction = game.actions.find(x=>x.actorId===target.id && x.type!=="skip");
        if (blockedAction) blockedAction.cancelled = true;
      }
    }
  });
  const lines = [];
  game.actions.forEach(a=>{
    if (a.type==="skip") return;
    const target = a.targetId ? playerById(a.targetId) : null;
    const targetRole = target ? target.role.name : null;
    if (a.cancelled) { lines.push(`L'action du ${a.role} a été bloquée.`); return; }
    if (a.type==="role") lines.push(`Le Voyant a consulté le rôle d'un joueur.`);
    else if (a.type==="camp" || a.type==="isShadow" || a.type==="clue") lines.push(`Une enquête a été menée par un personnage doté d'un pouvoir d'observation.`);
    else if (a.type==="protect" || a.type==="save") lines.push(`Le ${a.role} a placé une protection.`);
    else if (a.type==="block") lines.push(`Le Saboteur a tenté de bloquer l'action d'un joueur.`);
    else if (a.type==="steal") lines.push(`Un personnage a tenté un vol discret.`);
    else if (a.type==="transfer") lines.push(`Le Banquier a effectué un transfert d'influence.`);
    else if (a.type==="pact") lines.push(`Le Diplomate a proposé un pacte.`);
    else if (a.type==="suspect") lines.push(`Le Bouffon a désigné un suspect.`);
    else if (a.type==="predict") lines.push(`Le Prophète a formulé une prédiction.`);
    else lines.push(`Le ${a.role} a utilisé son pouvoir spécial.`);
  });
  game.report = shuffle(lines);
  game.phase="report"; save(); showReport();
}
function showReport() {
  updateStatus("Rapport des actions");
  const content = game.report.length ? game.report.map((line,i)=>`<div class="result-box"><p><b>Événement ${i+1}</b></p><p>${escapeHTML(line)}</p></div>`).join("") : `<p>Aucune action spéciale n'a été utilisée.</p>`;
  render(panel("RAPPORT PUBLIC","Ce qui s'est passé…",`
    <p>Les événements ci-dessous sont présentés dans un ordre aléatoire. Les noms des joueurs et leurs identités secrètes ne sont jamais affichés.</p>
    ${content}
    <div class="notice">Rappel : pendant la discussion, il est interdit de révéler publiquement son rôle. Vous pouvez argumenter, accuser ou mentir, mais chacun garde son identité secrète.</div>
    <button class="primary-btn" id="toDiscussion">Commencer la discussion →</button>
  `));
  $("toDiscussion").onclick = showDiscussion;
}

function showDiscussion() {
  game.phase="discussion"; save(); updateStatus("Discussion");
  render(panel("DÉBAT ENTRE JOUEURS","La discussion commence",`
    <p>Posez vos questions, confrontez les versions et essayez de découvrir les intentions des autres joueurs.</p>
    <div class="notice"><b>Règle fondamentale :</b> personne ne peut révéler officiellement son rôle à tout le monde. Les joueurs peuvent discuter librement, mais les identités doivent rester secrètes.</div>
    <p>Joueurs encore en jeu : <b>${alivePlayers().length}</b></p>
    <div class="actions"><button class="primary-btn" id="finishDiscussion">Passer au vote individuel →</button></div>
  `));
  $("finishDiscussion").onclick = () => { game.voteIndex=0; game.votes=[]; showVotePass(); };
}

function showVotePass() {
  updateStatus("Vote secret");
  const voters = alivePlayers();
  if (game.voteIndex >= voters.length) { countVotes(); return; }
  const p = voters[game.voteIndex];
  passCard(p,"Vote individuel",`Passe le téléphone à <b>${escapeHTML(p.name)}</b>. Son vote restera secret jusqu'à la fin du tour.`, "C'est moi", showVoteForm, `Vote ${game.voteIndex+1} sur ${voters.length}`);
}
function showVoteForm() {
  const p = alivePlayers()[game.voteIndex];
  const candidates = alivePlayers().filter(x=>x.id!==p.id);
  render(panel("BULLETIN SECRET","Qui veux-tu exclure ?",`
    <p>Choisis une seule personne. Ton choix ne sera pas montré aux autres joueurs.</p>
    <div class="option-list">${candidates.map(x=>`<button class="option" data-vote="${x.id}">${escapeHTML(x.name)}</button>`).join("")}</div>
    <p class="message-line" id="voteError"></p>
  `));
  document.querySelectorAll("[data-vote]").forEach(btn=>btn.onclick=()=>{
    const targetId=Number(btn.dataset.vote);
    game.votes.push({voterId:p.id,targetId:playerById(targetId)?.voteMuted ? null : targetId});
    save();
    render(panel("VOTE ENREGISTRÉ","Ton choix est secret",`
      <div class="center"><div class="sigil">✓</div><p>Ton vote a été enregistré. Personne ne peut le consulter.</p>
      <button class="primary-btn" id="hideVote">Masquer et passer le téléphone →</button></div>
    `));
    $("hideVote").onclick=()=>{game.voteIndex++;save();showVotePass();};
  });
}
function countVotes() {
  const counts={};
  game.votes.forEach(v=>{if(v.targetId) counts[v.targetId]=(counts[v.targetId]||0)+1;});
  const max=Math.max(0,...Object.values(counts));
  const winners=Object.keys(counts).filter(id=>counts[id]===max);
  if (!max || winners.length!==1) {
    game.lastExcluded=null;
    showVoteResult(null, winners.length>1);
    return;
  }
  const target=playerById(Number(winners[0]));
  if (!target || target.protected) {
    game.lastExcluded=null;
    showVoteResult(target || null,false,true);
    return;
  }
  target.alive=false;
  game.lastExcluded=target.id;
  showVoteResult(target,false,false);
}
function showVoteResult(excluded,tie=false,protectedTarget=false) {
  updateStatus("Résultat du vote");
  let text="";
  if (tie) text="Le vote est à égalité. Personne n'est exclu.";
  else if (protectedTarget) text=`${escapeHTML(excluded.name)} était la cible du vote, mais une protection a empêché son exclusion.`;
  else if (excluded) text=`${escapeHTML(excluded.name)} est exclu(e) de la partie. Son personnage était : ${escapeHTML(excluded.role.name)} (${escapeHTML(excluded.role.camp)}).`;
  else text="Aucun vote valide n'a été comptabilisé.";
  render(panel("LES MASQUES TOMBENT","Résultat du vote",`
    <div class="result-box"><h3>${excluded && !protectedTarget ? escapeHTML(excluded.name) : "Décision du groupe"}</h3><p>${text}</p></div>
    ${checkVictory() ? `<button class="primary-btn" id="showVictory">Voir le verdict final →</button>` : `<button class="primary-btn" id="nextRound">Continuer la partie →</button>`}
  `));
  if (checkVictory()) $("showVictory").onclick=showVictory;
  else $("nextRound").onclick=nextRound;
}
function checkVictory() {
  const alive=alivePlayers();
  if (alive.length<=1) return true;
  return new Set(alive.map(p=>p.role.camp)).size===1;
}
function showVictory() {
  game.ended=true; game.phase="finished"; save(); updateStatus("Partie terminée");
  const alive=alivePlayers();
  let headline,detail;
  if (alive.length===1) {
    headline=`${escapeHTML(alive[0].name)} remporte la partie !`;
    detail=`Dernier survivant — rôle : ${escapeHTML(alive[0].role.name)} (${escapeHTML(alive[0].role.camp)}).`;
  } else if (alive.length>0) {
    headline=`Victoire du camp ${escapeHTML(alive[0].role.camp)} !`;
    detail=`Tous les joueurs encore vivants appartiennent au même camp.`;
  } else {
    headline="Personne ne survit.";
    detail="La partie se termine sans survivant.";
  }
  render(panel("FIN DE PARTIE","La nuit a choisi son camp",`
    <div class="role-card"><h3>${headline}</h3><p>${detail}</p></div>
    <h3>Identités révélées</h3>
    ${game.players.map(p=>`<div class="result-box"><b>${escapeHTML(p.name)}</b><p>${escapeHTML(p.role.name)} — ${escapeHTML(p.role.camp)} ${p.alive?"• Survivant":"• Exclu"}</p></div>`).join("")}
    <button class="primary-btn" id="newGame">Nouvelle partie</button>
  `));
  $("newGame").onclick=home;
}
function nextRound() {
  game.round++;
  game.players.forEach(p=>{p.protected=false;p.blocked=false;p.mislead=false;p.voteMuted=false;p.suspected=false;});
  game.actions=[];game.report=[];game.privateResults={};game.index=0;game.actionIndex=0;game.voteIndex=0;
  game.phase="actions";save();showActionPass();
}
function home() {
  game=null; updateStatus("En attente");
  render(`<div class="hero"><div class="sigil">✦</div><p class="eyebrow">LA VÉRITÉ A UN PRIX</p><h2>À qui peux-tu<br><span>faire confiance ?</span></h2><p class="intro">Chaque joueur cache une identité. Chaque décision peut changer le destin de la partie.</p><button class="primary-btn" id="startBtn">Commencer une partie <span>→</span></button></div><div class="rules-preview"><div><b>01</b><span>Rôles secrets</span></div><div><b>02</b><span>Actions individuelles</span></div><div><b>03</b><span>Discussion & vote</span></div></div>`);
  $("startBtn").onclick=startSetup;
}
$("startBtn").onclick=startSetup;
