
"use strict";

/* =========================================
   SHADOWS - MOTEUR DU JEU
========================================= */

const $ = id => document.getElementById(id);

const ROLES = {
    villageois: {
        nom: "Villageois",
        icone: "♟",
        camp: "Village",
        description: "Tu es un habitant du village. Tu dois découvrir les Loups-Garous.",
        pouvoir: "Aucun pouvoir spécial. Observe, discute et vote."
    },
    loup: {
        nom: "Loup-Garou",
        icone: "🐺",
        camp: "Loups-Garous",
        description: "Tu fais partie des Loups-Garous. Tu connais les autres loups.",
        pouvoir: "Chaque nuit, participe au choix de la victime."
    },
    alpha: {
        nom: "Loup Alpha",
        icone: "🐺",
        camp: "Loups-Garous",
        description: "Tu es le chef des Loups-Garous.",
        pouvoir: "Tu participes au choix de la victime et départages les égalités. Tu ne peux jamais choisir un autre loup comme victime."
    },
    voyant: {
        nom: "Voyant",
        icone: "🔮",
        camp: "Village",
        description: "Tu peux découvrir le véritable rôle d'un joueur.",
        pouvoir: "Découvre le rôle d'un joueur. Tu dois attendre une nuit entre deux utilisations."
    },
    cupidon: {
        nom: "Cupidon",
        icone: "💘",
        camp: "Village",
        description: "Tu relies deux personnes par un lien amoureux.",
        pouvoir: "Uniquement pendant la première nuit, choisis deux joueurs. Si l'un meurt, l'autre meurt aussi."
    },
    magicien: {
        nom: "Magicien",
        icone: "🧪",
        camp: "Village",
        description: "Tu possèdes deux potions mystérieuses.",
        pouvoir: "Une potion de vie pour sauver la victime des loups et une potion de mort pour éliminer quelqu'un. Chaque potion revient après deux nuits de recharge."
    },
    chasseur: {
        nom: "Chasseur",
        icone: "🏹",
        camp: "Village",
        description: "Tu es un chasseur redoutable.",
        pouvoir: "Lorsque tu es éliminé, tu peux tirer sur un joueur pendant la nuit. Tu disposes d'une balle, rechargeable après deux nuits."
    },
    echangeur: {
        nom: "Échangeur",
        icone: "🔁",
        camp: "Neutre",
        description: "Tu peux échanger les rôles de deux joueurs.",
        pouvoir: "Échange les rôles de deux joueurs. Les nouveaux rôles seront actifs à partir de la nuit suivante. Recharge après deux nuits."
    },
    garde: {
        nom: "Garde",
        icone: "🛡️",
        camp: "Village",
        description: "Tu protèges les habitants.",
        pouvoir: "Protège une personne pendant la nuit. Tu ne peux pas protéger la même personne deux nuits consécutives."
    },
    espion: {
        nom: "Espion",
        icone: "🕵️",
        camp: "Village",
        description: "Tu recherches les indices cachés.",
        pouvoir: "Une fois par partie, découvre si un joueur appartient au camp des Loups-Garous."
    },
    sorciereNoire: {
        nom: "Sorcière noire",
        icone: "🌑",
        camp: "Loups-Garous",
        description: "Tu aides secrètement les Loups-Garous.",
        pouvoir: "Une fois par partie, bloque le pouvoir nocturne d'un joueur."
    }
};

let nombre = 6;
let joueurs = [];
let manche = 1;
let phase = "configuration";
let distributionIndex = 0;
let actionIndex = 0;
let actionsNuit = [];
let votes = [];
let votesNuit = [];
let cibleLoups = null;
let cibleProtegee = null;
let cibleBloquee = null;
let amoureux = [];
let mortsCetteNuit = [];
let historique = [];

let choixTemporaire = [];
let actionEnCours = null;
let attenteIdentite = false;
let dernierVoyant = null;
let dernierGarde = null;
let dernierEchange = -10;
let dernierTir = -10;
let potionVieDisponible = true;
let potionMortDisponible = true;
let rechargeVie = -1;
let rechargeMort = -1;
let balleDisponible = true;
let espionUtilise = false;
let blocageUtilise = false;
let roleEchangeEnAttente = [];
let maire = null;
let candidatsEgalite = [];
let modeVote = "normal";

/* =========================================
   OUTILS
========================================= */

function melanger(tableau) {
    const copie = [...tableau];

    for (let i = copie.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copie[i], copie[j]] = [copie[j], copie[i]];
    }

    return copie;
}

function afficherEcran(id) {
    document.querySelectorAll(".screen").forEach(e => {
        e.classList.remove("active");
    });

    $(id).classList.add("active");
}

function vivants() {
    return joueurs.filter(j => j.vivant);
}

function trouver(id) {
    return joueurs.find(j => j.id === id);
}

function nom(id) {
    return trouver(id)?.nom || "Inconnu";
}

function estLoup(joueur) {
    return joueur && ["loup", "alpha", "sorciereNoire"].includes(joueur.role);
}

function tousLesLoups() {
    return joueurs.filter(j => j.vivant && estLoup(j));
}

function choixJoueurs(exclus = []) {
    return vivants().filter(j => !exclus.includes(j.id));
}

function boutonAction(texte, fonction, classe = "") {
    const bouton = document.createElement("button");
    bouton.className = "btn primary";
    bouton.style.marginTop = "12px";
    bouton.textContent = texte;
    bouton.onclick = fonction;

    return bouton;
}

function afficherTextePhase(titre, description, label = "LA NUIT") {
    $("phaseLabel").textContent = label;
    $("titrePhase").textContent = titre;
    $("descriptionPhase").textContent = description;
}

function actualiserJoueurs() {
    $("compteurVivants").textContent = vivants().length;
    $("compteurMorts").textContent = joueurs.length - vivants().length;

    $("listeJoueurs").innerHTML = joueurs.map(j => `
        <div class="player-line">
            <span>${echapper(j.nom)}</span>
            <strong class="${j.vivant ? "alive" : "dead"}">
                ${j.vivant ? "EN VIE" : "ÉLIMINÉ"}
            </strong>
        </div>
    `).join("");
}

function echapper(texte) {
    return String(texte).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function ajouterAction(titre, description, callback) {
    const zone = $("zoneAction");
    const bouton = boutonAction(titre, callback);
    zone.appendChild(bouton);
    if (description) {
        const info = document.createElement("p");
        info.className = "action-info";
        info.textContent = description;
        zone.insertBefore(info, bouton);
    }
}

function demanderIdentite(joueur, message, suite) {
    actionEnCours = { joueur, suite };
    attenteIdentite = true;

    $("zoneAction").innerHTML = `
        <div class="action-info">
            ${echapper(message)}
        </div>
        <h3 style="margin:18px 0;text-align:center">
            Passe le téléphone à ${echapper(joueur.nom)}
        </h3>
        <button class="btn primary" id="identiteBtn">C'EST MOI</button>
    `;

    $("identiteBtn").onclick = () => {
        attenteIdentite = false;
        afficherEcran("jeu");
        suite();
    };
}

function terminerAction() {
    actionIndex++;
    executerActionSuivante();
}

/* =========================================
   CONFIGURATION
========================================= */

function ouvrirConfiguration() {
    afficherEcran("configuration");
    genererNoms();
}

function retourAccueil() {
    afficherEcran("accueil");
}

function changerNombre(delta) {
    nombre = Math.max(4, Math.min(20, nombre + delta));
    $("nombreAffiche").textContent = nombre;
    genererNoms();
}

function genererNoms() {
    const zone = $("zoneNoms");
    if (!zone) return;

    const anciennesValeurs = [
        ...zone.querySelectorAll("input")
    ].map(input => input.value);

    zone.innerHTML = "";

    for (let i = 0; i < nombre; i++) {
        const input = document.createElement("input");
        input.className = "name-input";
        input.placeholder = `Nom du joueur ${i + 1}`;
        input.maxLength = 25;
        input.value = anciennesValeurs[i] || "";

        zone.appendChild(input);
    }
}

function construireRoles() {
    let deck = [];

    const loups = Math.max(1, Math.floor(nombre / 4));

    if (loups >= 2) {
        deck.push("alpha");
        for (let i = 1; i < loups; i++) deck.push("loup");
    } else {
        deck.push("loup");
    }

    const rolesSpeciaux = [
        "voyant",
        "garde",
        "magicien",
        "chasseur",
        "cupidon",
        "echangeur",
        "espion"
    ];

    let places = nombre - deck.length;

    for (const role of rolesSpeciaux) {
        if (places <= 0) break;
        deck.push(role);
        places--;
    }

    while (deck.length < nombre) {
        deck.push("villageois");
    }

    return melanger(deck);
}

function demarrerDistribution() {
    const inputs = [...$("zoneNoms").querySelectorAll("input")];

    const noms = inputs.map((input, index) =>
        input.value.trim() || `Joueur ${index + 1}`
    );

    const nomsUniq = noms.map(n => n.toLowerCase());

    if (new Set(nomsUniq).size !== nomsUniq.length) {
        alert("Chaque joueur doit avoir un nom différent.");
        return;
    }

    const roles = construireRoles();

    joueurs = noms.map((n, i) => ({
        id: i,
        nom: n,
        role: roles[i],
        vivant: true,
        vote: null,
        potionVie: true,
        potionMort: true,
        derniereCibleGarde: null
    }));

    manche = 1;
    distributionIndex = 0;
    amoureux = [];
    historique = [];
    maire = null;
    dernierVoyant = null;
    dernierGarde = null;
    dernierEchange = -10;
    dernierTir = -10;
    potionVieDisponible = true;
    potionMortDisponible = true;
    rechargeVie = -1;
    rechargeMort = -1;
    balleDisponible = true;
    espionUtilise = false;
    blocageUtilise = false;

    afficherProchainRole();
}

function afficherProchainRole() {
    if (distributionIndex >= joueurs.length) {
        afficherEcran("finDistribution");
        return;
    }

    const joueur = joueurs[distributionIndex];

    $("messageDistribution").textContent =
        `Le téléphone est destiné à ${joueur.nom}.`;

    $("nomJoueurActuel").textContent = joueur.nom;

    afficherEcran("distribution");
}

function revelerRole() {
    const joueur = joueurs[distributionIndex];
    const role = ROLES[joueur.role];

    $("iconeRole").textContent = role.icone;
    $("nomRole").textContent = role.nom;
    $("factionRole").textContent = role.camp;
    $("descriptionRole").textContent = role.description;
    $("pouvoirRole").textContent = role.pouvoir;

    afficherEcran("roleRevele");
}

function cacherRole() {
    distributionIndex++;
    afficherProchainRole();
}

/* =========================================
   DÉBUT DE PARTIE
========================================= */

function commencerPartie() {
    afficherEcran("jeu");
    $("numeroManche").textContent = manche;
    actualiserJoueurs();
    preparerNuit();
}

/* =========================================
   PRÉPARATION DE LA NUIT
========================================= */

function preparerNuit() {
    phase = "nuit";

    cibleLoups = null;
    cibleProtegee = null;
    cibleBloquee = null;
    mortsCetteNuit = [];
    votesNuit = [];
    actionIndex = 0;
    actionsNuit = [];

    if (rechargeVie !== -1 && manche >= rechargeVie) {
        potionVieDisponible = true;
        rechargeVie = -1;
    }

    if (rechargeMort !== -1 && manche >= rechargeMort) {
        potionMortDisponible = true;
        rechargeMort = -1;
    }

    if (!balleDisponible && manche >= dernierTir + 2) {
        balleDisponible = true;
    }

    const acteurs = vivants();

    const ajouter = (role, condition = () => true) => {
        acteurs.filter(j => j.role === role && condition(j))
            .forEach(j => actionsNuit.push({ joueur: j, role }));
    };

    if (manche === 1) ajouter("cupidon");

    ajouter("echangeur", () => manche >= dernierEchange + 2);
    ajouter("loup");
    ajouter("alpha");
    ajouter("sorciereNoire", () => !blocageUtilise);
    ajouter("garde");
    ajouter("magicien", () => potionVieDisponible || potionMortDisponible);
    ajouter("voyant", () => dernierVoyant !== manche - 1);
    ajouter("espion", () => !espionUtilise);

    // Les loups agissent ensemble : leurs choix sont recueillis séparément.
    const loups = acteurs.filter(j => estLoup(j));

    actionsNuit = actionsNuit.filter(a =>
        a.role !== "loup" && a.role !== "alpha"
    );

    if (loups.length) {
        actionsNuit.push({
            joueur: null,
            role: "loups",
            participants: loups
        });
    }

    $("numeroManche").textContent = manche;
    actualiserJoueurs();

    afficherTextePhase(
        `Nuit ${manche}`,
        "Le village s'endort. Les joueurs dotés de pouvoirs vont agir secrètement."
    );

    executerActionSuivante();
}

/* =========================================
   EXÉCUTION DES ACTIONS NOCTURNES
========================================= */

function executerActionSuivante() {
    $("zoneAction").innerHTML = "";

    if (actionIndex >= actionsNuit.length) {
        resoudreNuit();
        return;
    }

    const action = actionsNuit[actionIndex];

    if (action.role === "loups") {
        actionLoups(action);
        return;
    }

    demanderIdentite(
        action.joueur,
        "Une action secrète va commencer.",
        () => lancerPouvoir(action)
    );
}

function choisirCible(joueur, message, exclus = [], callback) {
    const zone = $("zoneAction");
    zone.innerHTML = `<p class="action-info">${echapper(message)}</p>`;

    choixTemporaire = [];

    choixJoueurs(exclus).forEach(cible => {
        const btn = document.createElement("button");
        btn.className = "player-choice";
        btn.textContent = cible.nom;

        btn.onclick = () => {
            choixTemporaire = [cible.id];

            zone.querySelectorAll(".player-choice").forEach(b =>
                b.classList.remove("selected")
            );

            btn.classList.add("selected");
        };

        zone.appendChild(btn);
    });

    ajouterAction("CONFIRMER", () => {
        if (!choixTemporaire.length) {
            alert("Choisis un joueur.");
            return;
        }

        const id = choixTemporaire[0];
        choixTemporaire = [];
        callback(id);
    });
}

function lancerPouvoir(action) {
    const joueur = action.joueur;

    switch (action.role) {

        case "cupidon":
            if (manche !== 1) return terminerAction();

            choisirDeuxAmoureux(joueur);
            break;

        case "echangeur":
            if (manche < dernierEchange + 2) return terminerAction();

            choisirDeuxJoueursEchange(joueur);
            break;

        case "garde":
            choisirCible(
                joueur,
                "Choisis la personne que tu souhaites protéger.",
                [joueur.id, ...(dernierGarde !== null ? [dernierGarde] : [])],
                id => {
                    cibleProtegee = id;
                    dernierGarde = id;
                    terminerAction();
                }
            );
            break;

        case "voyant":
            if (dernierVoyant === manche - 1) return terminerAction();

            choisirCible(joueur, "Découvre le rôle d'un joueur.", [joueur.id], id => {
                const cible = trouver(id);
                const role = ROLES[cible.role];

                dernierVoyant = manche;

                $("zoneAction").innerHTML = `
                    <div class="action-info">
                        ${echapper(cible.nom)} est : <strong>${role.nom}</strong>
                    </div>
                `;

                ajouterAction("CONTINUER", terminerAction);
            });
            break;

        case "magicien":
            actionMagicien(joueur);
            break;

        case "espion":
            choisirCible(joueur, "Examine le camp d'un joueur.", [joueur.id], id => {
                espionUtilise = true;

                $("zoneAction").innerHTML = `
                    <div class="action-info">
                        ${nom(id)} appartient au camp
                        <strong>${estLoup(trouver(id)) ? "des Loups-Garous" : "du Village"}</strong>.
                    </div>
                `;

                ajouterAction("CONTINUER", terminerAction);
            });
            break;

        case "sorciereNoire":
            choisirCible(joueur, "Choisis un joueur dont le pouvoir sera bloqué cette nuit.", [joueur.id], id => {
                cibleBloquee = id;
                blocageUtilise = true;
                terminerAction();
            });
            break;
    }
}

/* =========================================
   CUPIDON
========================================= */

function choisirDeuxAmoureux() {
    choixTemporaire = [];

    $("zoneAction").innerHTML = `
        <p class="action-info">
            Choisis deux personnes qui seront liées par l'amour.
        </p>
    `;

    vivants().forEach(j => {
        const btn = document.createElement("button");
        btn.className = "player-choice";
        btn.textContent = j.nom;

        btn.onclick = () => {
            if (choixTemporaire.includes(j.id)) {
                choixTemporaire = choixTemporaire.filter(id => id !== j.id);
                btn.classList.remove("selected");
            } else if (choixTemporaire.length < 2) {
                choixTemporaire.push(j.id);
                btn.classList.add("selected");
            }
        };

        $("zoneAction").appendChild(btn);
    });

    ajouterAction("CONFIRMER LES DEUX AMOUREUX", () => {
        if (choixTemporaire.length !== 2) {
            alert("Choisis exactement deux personnes.");
            return;
        }

        amoureux = [...choixTemporaire];
        choixTemporaire = [];
        terminerAction();
    });
}

/* =========================================
   ÉCHANGEUR
========================================= */

function choisirDeuxJoueursEchange() {
    choixTemporaire = [];

    $("zoneAction").innerHTML = `
        <p class="action-info">
            Choisis deux joueurs pour échanger leurs rôles.
            Le changement sera actif à partir de la prochaine nuit.
        </p>
    `;

    vivants().forEach(j => {
        const btn = document.createElement("button");
        btn.className = "player-choice";
        btn.textContent = j.nom;

        btn.onclick = () => {
            if (choixTemporaire.includes(j.id)) {
                choixTemporaire = choixTemporaire.filter(id => id !== j.id);
                btn.classList.remove("selected");
            } else if (choixTemporaire.length < 2) {
                choixTemporaire.push(j.id);
                btn.classList.add("selected");
            }
        };

        $("zoneAction").appendChild(btn);
    });

    ajouterAction("CONFIRMER L'ÉCHANGE", () => {
        if (choixTemporaire.length !== 2) {
            alert("Choisis deux joueurs.");
            return;
        }

        const [a, b] = choixTemporaire;
        const joueurA = trouver(a);
        const joueurB = trouver(b);

        const ancienRoleA = joueurA.role;
        joueurA.role = joueurB.role;
        joueurB.role = ancienRoleA;

        dernierEchange = manche;
        roleEchangeEnAttente = [a, b];

        choixTemporaire = [];

        $("zoneAction").innerHTML = `
            <div class="action-info">
                Les rôles ont été échangés. Les deux joueurs doivent découvrir
                leur nouvelle identité discrètement.
            </div>
        `;

        ajouterAction("RÉVÉLER LES NOUVEAUX RÔLES", () => {
            revelerNouveauxRoles(0);
        });
    });
}

function revelerNouveauxRoles(index) {
    if (index >= roleEchangeEnAttente.length) {
        roleEchangeEnAttente = [];
        terminerAction();
        return;
    }

    const joueur = trouver(roleEchangeEnAttente[index]);
    const role = ROLES[joueur.role];

    demanderIdentite(
        joueur,
        "Le téléphone doit être remis au joueur concerné.",
        () => {
            $("zoneAction").innerHTML = `
                <div class="role-card">
                    <div class="role-icon">${role.icone}</div>
                    <h2>${role.nom}</h2>
                    <p>${role.description}</p>
                    <div class="power-box">
                        <strong>TON POUVOIR</strong>
                        <p>${role.pouvoir}</p>
                    </div>
                </div>
            `;

            ajouterAction("CACHER ET CONTINUER", () => {
                revelerNouveauxRoles(index + 1);
            });
        }
    );
}

/* =========================================
   LOUPS-GAROUS
========================================= */

function actionLoups(action) {
    const participants = action.participants.filter(j => j.vivant);
    const votesLocaux = [];

    function voteLoup(index) {
        if (index >= participants.length) {
            const comptes = {};

            votesLocaux.forEach(id => {
                comptes[id] = (comptes[id] || 0) + 1;
            });

            const maximum = Math.max(...Object.values(comptes));
            let gagnants = Object.keys(comptes)
                .filter(id => comptes[id] === maximum)
                .map(Number);

            const alpha = participants.find(j => j.role === "alpha");

            if (gagnants.length > 1 && alpha) {
                demanderIdentite(
                    alpha,
                    "Tu es le Loup Alpha. Départage les choix des loups.",
                    () => choisirCible(
                        alpha,
                        "Choisis une victime parmi les propositions des loups.",
                        [],
                        id => {
                            cibleLoups = id;
                            terminerAction();
                        }
                    )
                );
            } else {
                cibleLoups = gagnants[0];
                terminerAction();
            }

            return;
        }

        const joueur = participants[index];

        demanderIdentite(
            joueur,
            "Les Loups-Garous choisissent leur victime. Ne montre pas ton choix aux autres.",
            () => {
                choisirCible(
                    joueur,
                    "Choisis une victime. Les Loups-Garous ne peuvent pas se tuer entre eux.",
                    participants.map(j => j.id),
                    id => {
                        votesLocaux.push(id);
                        voteLoup(index + 1);
                    }
                );
            }
        );
    }

    if (!participants.length) return terminerAction();

    voteLoup(0);
}

/* =========================================
   MAGICIEN
========================================= */

function actionMagicien(joueur) {
    $("zoneAction").innerHTML = `
        <p class="action-info">
            Les Loups-Garous ont choisi leur victime : 
            ${cibleLoups === null ? "aucune victime" : nom(cibleLoups)}.
        </p>
    `;

    if (potionVieDisponible) {
        ajouterAction("UTILISER LA POTION DE VIE", () => {
            if (cibleLoups === null) {
                alert("Il n'y a personne à sauver.");
                return;
            }

            cibleLoups = null;
            potionVieDisponible = false;
            rechargeVie = manche + 2;
            terminerAction();
        });
    }

    if (potionMortDisponible) {
        ajouterAction("UTILISER LA POTION DE MORT", () => {
            choisirCible(joueur, "Choisis la personne à éliminer.", [joueur.id], id => {
                mortsCetteNuit.push(id);
                potionMortDisponible = false;
                rechargeMort = manche + 2;
                terminerAction();
            });
        });
    }

    ajouterAction("GARDER MES POTIONS", terminerAction);
}

/* =========================================
   RÉSOLUTION DE LA NUIT
========================================= */

function tuer(id, raison = "") {
    const joueur = trouver(id);

    if (!joueur || !joueur.vivant) return;

    joueur.vivant = false;
    mortsCetteNuit.push(id);

    historique.push(`${joueur.nom} a été éliminé. ${raison}`);

    if (amoureux.includes(id)) {
        const autre = amoureux.find(x => x !== id);
        const partenaire = trouver(autre);

        if (partenaire && partenaire.vivant) {
            tuer(autre, "Il était lié par amour.");
        }
    }

    if (joueur.role === "chasseur" && balleDisponible) {
        declencherTir(joueur);
    }
}

function resoudreNuit() {
    if (cibleLoups !== null && cibleLoups !== cibleProtegee) {
        tuer(cibleLoups, "Victime des Loups-Garous.");
    }

    if (cibleProtegee !== null && cibleLoups === cibleProtegee) {
        historique.push(`${nom(cibleProtegee)} a été protégé pendant la nuit.`);
    }

    [...new Set(mortsCetteNuit)].forEach(id => {
        const joueur = trouver(id);
        if (joueur && joueur.vivant) tuer(id);
    });

    mortsCetteNuit = [...new Set(mortsCetteNuit)];

    afficherAube();
}

function afficherAube() {
    phase = "jour";
    actualiserJoueurs();

    $("zoneAction").innerHTML = "";

    const nomsMorts = mortsCetteNuit
        .map(id => nom(id))
        .join(", ");

    afficherTextePhase(
        "Le jour se lève",
        nomsMorts
            ? `Cette nuit, les joueurs éliminés sont : ${nomsMorts}.`
            : "Personne n'a été éliminé cette nuit.",
        "LE JOUR"
    );

    if (verifierVictoire()) return;

    ajouterAction("PASSER AU CONSEIL", commencerConseil);
}

/* =========================================
   CHASSEUR
========================================= */

function declencherTir(chasseur) {
    if (!balleDisponible) return;

    balleDisponible = false;
    dernierTir = manche;

    $("zoneAction").innerHTML = "";

    demanderIdentite(
        chasseur,
        "Le Chasseur a été éliminé. Il peut utiliser sa balle pendant la nuit.",
        () => {
            choisirCible(
                chasseur,
                "Choisis une personne à éliminer avec ton tir.",
                [chasseur.id],
                id => {
                    tuer(id, "Éliminé par le Chasseur.");
                    actualiserJoueurs();
                    ajouterAction("CONTINUER", () => {
                        $("zoneAction").innerHTML = "";
                    });
                }
            );
        }
    );
}

/* =========================================
   CONSEIL ET VOTES
========================================= */

function commencerConseil() {
    phase = "vote";
    votes = [];
    modeVote = "normal";
    actionIndex = 0;

    afficherTextePhase(
        "Le conseil du village",
        "Discutez ensemble. Ensuite, chaque joueur vivant devra voter secrètement.",
        "LE JOUR"
    );

    ajouterAction("COMMENCER LES VOTES", afficherVoteSuivant);
}

function afficherVoteSuivant() {
    if (actionIndex >= vivants().length) {
        calculerVotes();
        return;
    }

    const joueursVivants = vivants();
    const joueur = joueursVivants[actionIndex];

    demanderIdentite(
        joueur,
        "Le vote est secret. Passe le téléphone à la personne concernée.",
        () => {
            choisirCible(
                joueur,
                modeVote === "normal"
                    ? "Vote pour le joueur que tu soupçonnes."
                    : "Vote pour choisir le Maire parmi les candidats.",
                [joueur.id],
                id => {
                    votes.push({ votant: joueur.id, cible: id });
                    actionIndex++;
                    afficherVoteSuivant();
                }
            );
        }
    );
}

function calculerVotes() {
    const comptes = {};

    votes.forEach(v => {
        comptes[v.cible] = (comptes[v.cible] || 0) + 1;
    });

    const maximum = Math.max(...Object.values(comptes), 0);

    const egalites = Object.keys(comptes)
        .filter(id => comptes[id] === maximum)
        .map(Number);

    if (modeVote === "maire") {
        const elu = egalites[0];
        maire = elu;
        $("zoneAction").innerHTML = `
            <p class="action-info">
                ${nom(maire)} devient Maire.
                En cas de prochaine égalité, il départagera les candidats.
            </p>
        `;

        ajouterAction("CONTINUER", () => eliminerApresVote(candidatsEgalite));
        return;
    }

    if (egalites.length > 1) {
        if (maire !== null && trouver(maire)?.vivant) {
            choisirVoteMaire(egalites);
        } else {
            lancerElectionMaire(egalites);
        }

        return;
    }

    eliminerApresVote(egalites);
}

function lancerElectionMaire(egalites) {
    candidatsEgalite = egalites;
    votes = [];
    actionIndex = 0;
    modeVote = "maire";

    afficherTextePhase(
        "Élection du Maire",
        "Il y a égalité. Les joueurs vont choisir un Maire parmi les candidats.",
        "LE JOUR"
    );

    afficherVoteSuivant();
}

function choisirVoteMaire(egalites) {
    $("zoneAction").innerHTML = `
        <p class="action-info">
            Égalité entre ${egalites.map(nom).join(" et ")}.
            Le Maire ${nom(maire)} doit départager les candidats.
        </p>
    `;

    demanderIdentite(
        trouver(maire),
        "Passe le téléphone au Maire.",
        () => {
            choisirCible(
                trouver(maire),
                "Désigne le joueur qui sera éliminé.",
                egalites.filter(id => id !== maire),
                id => eliminerApresVote([id])
            );
        }
    );
}

function eliminerApresVote(cibles) {
    if (!cibles || !cibles.length) {
        finJournee();
        return;
    }

    const id = cibles[0];

    tuer(id, "Éliminé par le vote du village.");

    $("zoneAction").innerHTML = `
        <div class="action-info">
            ${nom(id)} a été éliminé par le village.
            Son rôle était : <strong>${ROLES[trouver(id).role].nom}</strong>.
        </div>
    `;

    actualiserJoueurs();

    if (verifierVictoire()) return;

    ajouterAction("TERMINER LA JOURNÉE", finJournee);
}

function finJournee() {
    if (verifierVictoire()) return;

    manche++;
    preparerNuit();
}

/* =========================================
   VICTOIRE
========================================= */

function verifierVictoire() {
    const vivantsActuels = vivants();
    const loups = vivantsActuels.filter(estLoup);
    const village = vivantsActuels.filter(j => !estLoup(j));

    if (loups.length === 0) {
        terminerPartie(
            "VICTOIRE DU VILLAGE",
            "Tous les Loups-Garous ont été éliminés. Le village est libre."
        );
        return true;
    }

    if (loups.length >= village.length) {
        terminerPartie(
            "VICTOIRE DES LOUPS",
            "Les Loups-Garous contrôlent désormais le village."
        );
        return true;
    }

    if (vivantsActuels.length === 1) {
        terminerPartie(
            "DERNIER SURVIVANT",
            `${vivantsActuels[0].nom} est le dernier survivant.`
        );
        return true;
    }

    return false;
}

function terminerPartie(titre, description) {
    phase = "terminee";

    $("titreVictoire").textContent = titre;
    $("descriptionVictoire").textContent = description;

    $("rolesFinaux").innerHTML = joueurs.map(j => `
        <div class="final-role">
            <span>${echapper(j.nom)}</span>
            <strong>${ROLES[j.role].nom}</strong>
        </div>
    `).join("");

    afficherEcran("resultats");
}

/* =========================================
   RECOMMENCER
========================================= */

function recommencer() {
    joueurs = [];
    amoureux = [];
    manche = 1;
    distributionIndex = 0;
    votes = [];
    afficherEcran("accueil");
}

/* =========================================
   INITIALISATION
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    $("nombreAffiche").textContent = nombre;
    genererNoms();
});
