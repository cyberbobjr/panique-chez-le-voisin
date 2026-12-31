export const languages = ['fr', 'en', 'pt', 'es', 'de', 'it']
const table = new Map<string, string[]>()
let index = 0
export function setLanguage(code: string) {
  index = Math.max(0, languages.indexOf(code.split('-')[0].toLowerCase()))
  return languages[index]
}
export function t(key: string, ...values: number[]) {
  const text = table.get(key)?.[index] ?? key
  return values.length
    ? text.replace(/\{(\d+)\}/g, (_, n) => String(values[n]))
    : text
}
const rows = `
Nouveautés|What’s new|Novidades|Novedades|Neuigkeiten|Novità
Drôles de voisins|Funny neighbors|Vizinhos divertidos|Vecinos curiosos|Lustige Nachbarn|Vicini buffi
Rencontre le dormeur, le détective, le sportif, la mamie et le bricoleur !|Meet the sleepyhead, detective, athlete, granny and handyman!|Conheça o dorminhoco, o detetive, o atleta, a vovó e o faz-tudo!|¡Conoce al dormilón, al detective, al deportista, a la abuela y al manitas!|Lerne die Schlafmütze, den Detektiv, den Sportler, die Oma und den Tüftler kennen!|Conosci il dormiglione, il detective, lo sportivo, la nonna e il tuttofare!
Le chien pisteur a du flair ! Trouve une friandise pour le distraire.|The tracker dog has a great nose! Find a treat to distract him.|O cão farejador tem um ótimo faro! Ache um petisco para distraí-lo.|¡El perro rastreador tiene buen olfato! Busca una golosina para distraerlo.|Der Spürhund hat eine gute Nase! Finde ein Leckerli, um ihn abzulenken.|Il cane da fiuto ha un gran naso! Cerca un bocconcino per distrarlo.
Avant chaque maison, découvre qui t’attend et comment lui échapper.|Before each house, see who’s waiting and how to get away.|Antes de cada casa, veja quem está lá e como escapar.|Antes de entrar en cada casa, descubre quién te espera y cómo escapar.|Sieh vor jedem Haus, wer dort wartet und wie du entkommst.|Prima di ogni casa scopri chi ti aspetta e come scappare.
Remplis ton album gratuit dans l’onglet Voisins et gagne 8 nouveaux succès !|Fill your free album in the Neighbors tab and earn 8 new badges!|Complete o álbum grátis na aba Vizinhos e ganhe 8 novas conquistas!|¡Completa tu álbum gratis en la pestaña Vecinos y consigue 8 logros nuevos!|Fülle dein kostenloses Album unter Nachbarn und sammle 8 neue Erfolge!|Completa il tuo album gratuito nella scheda Vicini e ottieni 8 nuovi premi!
Qui habite ici ?|Who lives here?|Quem mora aqui?|¿Quién vive aquí?|Wer wohnt hier?|Chi abita qui?
Commencer|Start|Começar|Empezar|Los geht’s|Inizia
Voisins|Neighbors|Vizinhos|Vecinos|Nachbarn|Vicini
À découvrir|Not met yet|A descobrir|Por descubrir|Noch unbekannt|Da scoprire
Rencontres {0} · Victoires {1}|Met {0} · Wins {1}|Encontros {0} · Vitórias {1}|Encuentros {0} · Victorias {1}|Treffen {0} · Siege {1}|Incontri {0} · Vittorie {1}
Le voisin|The neighbor|O vizinho|El vecino|Der Nachbar|Il vicino
Il te poursuit dès qu’il te voit.|He chases you on sight.|Ele corre atrás de você assim que te vê.|Te persigue en cuanto te ve.|Er jagt dich, sobald er dich sieht.|Ti rincorre appena ti vede.
File derrière un mur !|Duck behind a wall!|Corra para trás de uma parede!|¡Corre detrás de una pared!|Flitz hinter eine Wand!|Corri dietro un muro!
Le dormeur|The sleepyhead|O dorminhoco|El dormilón|Die Schlafmütze|Il dormiglione
Un bruit suffit à le réveiller.|One sound wakes him up.|Um barulho já o acorda.|Un ruido basta para despertarlo.|Ein Geräusch weckt sie auf.|Basta un rumore per svegliarlo.
Marche doucement pendant sa sieste.|Tiptoe while he naps.|Ande devagar enquanto ele dorme.|Camina de puntillas mientras duerme.|Schleich leise vorbei, wenn sie schläft.|Cammina piano mentre dorme.
Le détective|The detective|O detetive|El detective|Der Detektiv|Il detective
Il suit tes empreintes.|He follows your footprints.|Ele segue suas pegadas.|Sigue tus huellas.|Er folgt deinen Spuren.|Segue le tue impronte.
Cache-toi le temps qu’elles disparaissent.|Hide until they fade.|Esconda-se até elas sumirem.|Escóndete hasta que desaparezcan.|Versteck dich, bis sie weg sind.|Nasconditi finché non spariscono.
Le sportif|The athlete|O atleta|El deportista|Der Sportler|Lo sportivo
Il fonce puis reprend son souffle.|He sprints, then catches his breath.|Ele corre e para para pegar fôlego.|Corre a tope y luego recupera el aliento.|Er sprintet und muss dann verschnaufen.|Scatta e poi riprende fiato.
Profite de sa pause pour filer !|Make a run for it while he rests!|Fuja enquanto ele descansa!|¡Escapa mientras descansa!|Hau ab, wenn er Pause macht!|Scappa mentre si riposa!
La mamie|Granny|A vovó|La abuela|Die Oma|La nonna
Elle vérifie les cachettes.|She checks hiding places.|Ela olha nos esconderijos.|Revisa los escondites.|Sie schaut in Verstecke.|Controlla i nascondigli.
Au signal, sors vite de ta cachette !|See the warning? Jump out fast!|Ao sinal, saia logo do esconderijo!|¡Sal del escondite en cuanto veas el aviso!|Beim Warnsignal schnell raus!|Al segnale esci subito dal nascondiglio!
Le bricoleur|The handyman|O faz-tudo|El manitas|Der Tüftler|Il tuttofare
Il désamorce tes pièges.|He disarms your traps.|Ele desarma suas armadilhas.|Desactiva tus trampas.|Er entschärft deine Fallen.|Disattiva le tue trappole.
Ramasse des pièces pendant qu’il travaille.|Grab coins while he works.|Pegue moedas enquanto ele trabalha.|Recoge monedas mientras trabaja.|Sammle Münzen, solange er arbeitet.|Raccogli monete mentre lavora.
Le chien pisteur|The tracker dog|O cão farejador|El perro rastreador|Der Spürhund|Il cane da fiuto
Il te flaire et aboie pour prévenir les voisins.|He sniffs you out and barks to alert the neighbors.|Ele fareja você e late para avisar os vizinhos.|Te olfatea y ladra para avisar a los vecinos.|Er erschnüffelt dich und warnt die Nachbarn mit Gebell.|Ti fiuta e abbaia per avvisare i vicini.
Donne-lui une friandise pour le distraire !|Give him a treat to distract him!|Dê um petisco para distraí-lo!|¡Dale una golosina para distraerlo!|Lenk ihn mit einem Leckerli ab!|Dagli un bocconcino per distrarlo!
Découverte !|New discovery!|Descoberta!|¡Descubrimiento!|Neu entdeckt!|Scoperta!
Friandise !|Dog treat!|Petisco!|¡Golosina!|Leckerli!|Bocconcino!
Donner la friandise|Give treat|Dar petisco|Dar golosina|Leckerli geben|Dai bocconcino
Merci !|Thanks!|Obrigado!|¡Gracias!|Danke!|Grazie!
Trouvé !|Found you!|Achei!|¡Te encontré!|Gefunden!|Trovato!
Sur la pointe des pieds|On tiptoe|Na ponta dos pés|De puntillas|Auf Zehenspitzen|In punta di piedi
Passe près du dormeur sans le réveiller.|Sneak past the sleepyhead without waking him.|Passe perto do dorminhoco sem acordá-lo.|Pasa cerca del dormilón sin despertarlo.|Schleich an der Schlafmütze vorbei, ohne sie zu wecken.|Passa accanto al dormiglione senza svegliarlo.
Sans laisser de traces|Without a trace|Sem deixar rastros|Sin dejar rastro|Spurlos weg|Senza lasciare tracce
Sème le détective.|Lose the detective.|Despiste o detetive.|Despista al detective.|Schüttle den Detektiv ab.|Semina il detective.
À bout de souffle|Out of breath|Sem fôlego|Sin aliento|Außer Atem|Senza fiato
Échappe au sprint du sportif.|Get away when the athlete sprints.|Escape da arrancada do atleta.|Escapa del esprint del deportista.|Entkomme dem Sportler beim Sprint.|Sfuggi allo scatto dello sportivo.
Pas vu, pas pris|Unseen, uncaught|Ninguém me viu|No me has visto|Knapp entwischt|Nessuno mi ha visto
Quitte ta cachette avant son inspection.|Leave your hiding place before Granny checks it.|Saia do esconderijo antes que a vovó olhe.|Sal del escondite antes de que la abuela lo revise.|Verlass dein Versteck, bevor die Oma nachsieht.|Esci dal nascondiglio prima che la nonna controlli.
En plein chantier|Work in progress|Em obras|En obras|Baustelle|Lavori in corso
Prends une pièce pendant que le bricoleur désamorce un piège.|Grab a coin while the handyman disarms a trap.|Pegue uma moeda enquanto o faz-tudo desarma uma armadilha.|Recoge una moneda mientras el manitas desactiva una trampa.|Hol dir eine Münze, während der Tüftler eine Falle entschärft.|Prendi una moneta mentre il tuttofare disattiva una trappola.
Bon toutou|Good boy|Bom garoto|Buen perrito|Braver Hund|Bravo cagnolino
Donne une friandise au chien.|Give the dog a treat.|Dê um petisco ao cão.|Dale una golosina al perro.|Gib dem Hund ein Leckerli.|Dai un bocconcino al cane.
Tout le quartier|The whole neighborhood|Toda a vizinhança|Todo el barrio|Die ganze Nachbarschaft|Tutto il quartiere
Rencontre tous les personnages.|Meet all the characters.|Conheça todos os personagens.|Conoce a todos los personajes.|Triff alle Figuren.|Incontra tutti i personaggi.
Sacré duo|Quite a pair|Que dupla|Vaya pareja|Starkes Duo|Che coppia
Gagne face à deux voisins différents.|Beat two different neighbors in one house.|Vença dois vizinhos diferentes na mesma casa.|Gana contra dos vecinos distintos en la misma casa.|Besiege zwei verschiedene Nachbarn in einem Haus.|Vinci contro due vicini diversi nella stessa casa.
Allumer la TV|Turn on TV|Ligar TV|Encender TV|TV an|Accendi TV
Régler le réveil|Set alarm|Programar alarme|Poner alarma|Wecker stellen|Punta la sveglia
Se déguiser|Wear box|Usar caixa|Usar caja|Karton an|Usa scatola
Quitter le carton|Leave box|Sair da caixa|Salir de la caja|Karton aus|Esci dalla scatola
Prendre le savon|Take soap|Pegar sabão|Coger jabón|Seife nehmen|Prendi sapone
Prendre la peluche|Take toy|Pegar ursinho|Coger peluche|Teddy nehmen|Prendi peluche
Poser la peluche|Drop toy|Soltar ursinho|Soltar peluche|Teddy ablegen|Posa peluche
Savonner|Spread soap|Ensaboar|Enjabonar|Einseifen|Insapona
Trésor|Treasure|Tesouro|Tesoro|Schatz|Tesoro
Maison secrète|Secret house|Casa secreta|Casa secreta|Geheimhaus|Casa segreta
Mission du jour|Daily mission|Missão do dia|Misión del día|Tagesmission|Missione del giorno
Ramasse 10 pièces|Collect 10 coins|Pegue 10 moedas|Recoge 10 monedas|Sammle 10 Münzen|Raccogli 10 monete
Cache-toi 2 fois|Hide twice|Esconda-se 2 vezes|Escóndete 2 veces|Verstecke dich zweimal|Nasconditi 2 volte
Fais 3 bêtises|Play 3 pranks|Faça 3 travessuras|Haz 3 travesuras|Spiele 3 Streiche|Fai 3 scherzi
Piège un voisin|Trap a neighbor|Pegue um vizinho na armadilha|Atrapa a un vecino|Stelle eine Falle|Intrappola un vicino
Défi réussi !|Challenge complete!|Desafio concluído!|¡Reto conseguido!|Aufgabe geschafft!|Sfida superata!
Mission réussie !|Mission complete!|Missão cumprida!|¡Misión cumplida!|Mission geschafft!|Missione compiuta!
Ni vu ni connu|Out of sight|Bem escondido|Bien escondido|Gut versteckt|Ben nascosto
Cache-toi deux fois dans une maison.|Hide twice in one house.|Esconda-se duas vezes na mesma casa.|Escóndete dos veces en una casa.|Verstecke dich zweimal im selben Haus.|Nasconditi due volte in una casa.
Insaisissable|Slippery paws|Escorregadio|Escurridizo|Flinke Pfoten|Sfuggente
Sème tes poursuivants.|Lose your pursuers.|Despiste quem te persegue.|Despista a tus perseguidores.|Schüttle deine Verfolger ab.|Semina chi ti insegue.
Farceur|Prankster|Travesso|Bromista|Schelm|Burlone
Fais trois bêtises dans une maison.|Play three pranks in one house.|Faça três travessuras na mesma casa.|Haz tres travesuras en una casa.|Spiele drei Streiche im selben Haus.|Fai tre scherzi in una casa.
Pépite|Gold nugget|Pepita|Pepita|Goldstück|Pepita
Trouve le trésor d’une maison secrète.|Find treasure in a secret house.|Ache o tesouro de uma casa secreta.|Encuentra el tesoro de una casa secreta.|Finde den Schatz im Geheimhaus.|Trova il tesoro in una casa segreta.
Poursuites semées|Chases escaped|Fugas|Escapadas|Entkommen|Fughe riuscite
Cachettes utilisées|Times hidden|Esconderijos usados|Escondites usados|Versteckt|Nascondigli usati
Voisins piégés|Neighbors trapped|Vizinhos pegos|Vecinos atrapados|Hereingelegt|Vicini in trappola
📺 Utilise la télécommande, la TV ou le réveil (3 s) pour faire diversion. Ferme une porte pour filer.|📺 Distract with the remote, TV or alarm (3 s). Close a door to escape.|📺 Distraia com o controle, a TV ou o alarme (3 s). Feche a porta para fugir.|📺 Distrae con el mando, la tele o la alarma (3 s). Cierra la puerta para huir.|📺 Lenke mit Fernbedienung, TV oder Wecker (3 s) ab. Tür zu und weg!|📺 Distrai con telecomando, TV o sveglia (3 s). Chiudi una porta per scappare.
📦 Avance sous le carton en gardant tes distances. Pose la peluche pour tromper le voisin ou le savon pour faire glisser plusieurs voisins.|📦 Move in the box but keep your distance. Drop the toy as a decoy or spread soap to trip several neighbors.|📦 Ande na caixa sem chegar perto. Solte o ursinho para enganar ou ensaboe o chão para fazer os vizinhos escorregarem.|📦 Muévete en la caja sin acercarte. Deja el peluche para engañar o usa jabón para que resbalen varios vecinos.|📦 Bleib im Karton auf Abstand. Lege den Teddy als Köder ab oder lass mehrere Nachbarn auf Seife ausrutschen.|📦 Nella scatola resta a distanza. Posa il peluche come esca o usa il sapone per far scivolare più vicini.
💎 Une mission facultative par jour. En Défi, cherche un trésor tous les 5 niveaux. Seules les pièces sont obligatoires.|💎 One optional daily mission. Find treasure every 5 houses in Challenge. Only coins are required.|💎 Uma missão diária opcional. No Desafio, procure o tesouro a cada 5 casas. Só as moedas são obrigatórias.|💎 Una misión diaria opcional. Busca el tesoro cada 5 casas en el Reto. Solo necesitas las monedas.|💎 Eine freiwillige Tagesmission. Suche in der Serie alle 5 Häuser einen Schatz. Nur Münzen sind Pflicht.|💎 Una missione facoltativa al giorno. Nella Sfida cerca il tesoro ogni 5 case. Servono solo le monete.
Rafraîchir|Refresh|Atualizar|Actualizar|Aktualisieren|Aggiorna
Jouer à deux|Play together|Jogar em dupla|Jugar en pareja|Zu zweit|Gioca in due
Choisis un mode pour vous deux|Choose a mode for both of you|Escolha o modo da dupla|Elige un modo para los dos|Wähle euren Modus|Scegli una modalità per due
Créer un salon|Create room|Criar sala|Crear sala|Raum erstellen|Crea stanza
Rejoindre un ami|Join a friend|Jogar com um amigo|Unirse a un amigo|Bei Freunden mitspielen|Unisciti a un amico
Rejoindre|Join|Entrar|Entrar|Beitreten|Entra
Scanner un QR code|Scan QR code|Ler código QR|Escanear QR|QR-Code scannen|Scansiona QR
Code du salon|Room code|Código da sala|Código de sala|Raumcode|Codice stanza
À partager uniquement avec ton ami.|Only share with your friend.|Compartilhe só com seu amigo.|Compártelo solo con tu amigo.|Nur mit deinem Freund teilen.|Condividilo solo con il tuo amico.
Reprendre à deux|Resume together|Retomar juntos|Seguir juntos|Gemeinsam weiter|Riprendi insieme
Pièces en commun. Approche-toi de ton ami pour le libérer. Si vous êtes pris tous les deux, c’est fini !|Shared coins. Get close to free your friend. If both get caught, it’s over!|Moedas em comum. Chegue perto para libertar seu amigo. Se pegarem os dois, acabou!|Monedas compartidas. Acércate para liberar a tu amigo. Si os atrapan a los dos, ¡se acabó!|Gemeinsame Münzen. Geh nah heran und befreie deinen Freund. Sind beide gefangen, ist Schluss!|Monete condivise. Avvicinati per liberare il tuo amico. Se vi catturano entrambi è finita!
Tu es capturé !|You’re caught!|Você foi pego!|¡Te atraparon!|Gefangen!|Ti hanno preso!
À libérer|Needs rescue|Para libertar|Por liberar|Befreien|Da liberare
Libérer|Rescue|Libertar|Liberar|Befreien|Libera
Connexion…|Connecting…|Conectando…|Conectando…|Verbinden…|Connessione…
Reconnexion…|Reconnecting…|Reconectando…|Reconectando…|Neu verbinden…|Riconnessione…
En attente de ton ami…|Waiting for your friend…|Esperando seu amigo…|Esperando a tu amigo…|Warten auf deinen Freund…|Aspetto il tuo amico…
Salon fermé.|Room closed.|Sala fechada.|Sala cerrada.|Raum geschlossen.|Stanza chiusa.
Salon complet, expiré ou indisponible.|Room full, expired or unavailable.|Sala cheia, expirada ou indisponível.|Sala llena, caducada o no disponible.|Raum voll, abgelaufen oder nicht erreichbar.|Stanza piena, scaduta o non disponibile.
Code invalide.|Invalid code.|Código inválido.|Código no válido.|Ungültiger Code.|Codice non valido.
Caméra indisponible. Entre le code.|Camera unavailable. Enter the code.|Câmera indisponível. Digite o código.|Cámara no disponible. Escribe el código.|Kamera fehlt. Gib den Code ein.|Fotocamera non disponibile. Inserisci il codice.
Mon profil|My profile|Meu perfil|Mi perfil|Mein Profil|Il mio profilo
Profil|Profile|Perfil|Perfil|Profil|Profilo
Animal|Animal|Animal|Animal|Tier|Animale
Couleur|Color|Cor|Color|Farbe|Colore
Numéro|Number|Número|Número|Nummer|Numero
Avatar|Avatar|Avatar|Avatar|Avatar|Avatar
Choisis ton pseudo|Pick a nickname|Escolha seu apelido|Elige tu apodo|Wähle deinen Namen|Scegli il tuo nome
Comment veux-tu créer ton pseudo ?|How do you want to make your nickname?|Como quer criar seu apelido?|¿Cómo quieres crear tu apodo?|Wie möchtest du deinen Namen erstellen?|Come vuoi creare il tuo nome?
Je choisis|I’ll choose|Eu escolho|Yo elijo|Ich wähle|Scelgo io
Au hasard|Random|Sortear|Al azar|Zufall|A caso
Retour|Back|Voltar|Atrás|Zurück|Indietro
Valider|Confirm|Confirmar|Confirmar|Bestätigen|Conferma
Effacer|Erase|Apagar|Borrar|Löschen|Cancella
Confirme ton pseudo pour continuer.|Confirm your nickname to continue.|Confirme seu apelido para continuar.|Confirma tu apodo para continuar.|Bestätige deinen Namen, um weiterzuspielen.|Conferma il tuo nome per continuare.
Tu peux jouer avec ton raton.|You can play with your raccoon.|Pode jogar com seu guaxinim.|Puedes jugar con tu mapache.|Du kannst mit deinem Waschbären spielen.|Puoi giocare con il tuo procione.
Supprimer le profil|Delete profile|Excluir perfil|Borrar perfil|Profil löschen|Elimina profilo
Le jeu garde ton pseudo et ton raton pendant 90 jours et tes résultats pendant 30 jours.|The game keeps your nickname and raccoon for 90 days and your results for 30 days.|O jogo guarda seu apelido e guaxinim por 90 dias e seus resultados por 30 dias.|El juego guarda tu apodo y tu mapache 90 días y tus resultados 30 días.|Das Spiel speichert deinen Namen und deinen Waschbären 90 Tage und deine Ergebnisse 30 Tage.|Il gioco conserva nome e procione per 90 giorni e i risultati per 30 giorni.
Tu peux jouer, on vérifiera ton pseudo plus tard.|You can play. We’ll check your nickname later.|Pode jogar. Vamos conferir seu apelido depois.|Puedes jugar. Comprobaremos tu apodo más tarde.|Du kannst spielen. Wir prüfen deinen Namen später.|Puoi giocare. Controlleremo il nome più tardi.
Pseudo disponible pour toi !|Nickname available to you!|Apelido disponível para você!|¡Apodo disponible para ti!|Dieser Name ist für dich frei!|Nome disponibile per te!
Pseudo déjà pris.|Nickname taken.|Apelido em uso.|Apodo ocupado.|Name vergeben.|Nome già usato.
Supprimer ton pseudo et ton raton ? Tu gardes tes pièces.|Delete your nickname and raccoon? You keep your coins.|Excluir seu apelido e guaxinim? Você mantém suas moedas.|¿Borrar tu apodo y tu mapache? Conservas tus monedas.|Namen und Waschbären löschen? Du behältst deine Münzen.|Eliminare nome e procione? Tieni le monete.
Pour supprimer ton profil, reconnecte la tablette à Internet.|Connect to the internet to delete your profile.|Conecte-se à internet para excluir seu perfil.|Conéctate a Internet para borrar tu perfil.|Verbinde dich zum Löschen deines Profils mit dem Internet.|Collegati a Internet per eliminare il tuo profilo.
Profil supprimé.|Profile deleted.|Perfil excluído.|Perfil borrado.|Profil gelöscht.|Profilo eliminato.
Partie illisible.|Cannot read saved game.|Jogo salvo ilegível.|No se puede leer la partida.|Spielstand nicht lesbar.|Salvataggio illeggibile.
Panique|Panic|Pânico|Pánico|Alarm|Panico
chez le voisin !|next door!|na vizinhança!|en casa del vecino|beim Nachbarn!|dal vicino!
Langue|Language|Idioma|Idioma|Sprache|Lingua
Difficulté|Difficulty|Dificuldade|Dificultad|Stufe|Difficoltà
Facile|Easy|Fácil|Fácil|Leicht|Facile
Normal|Normal|Normal|Normal|Normal|Normale
Difficile|Hard|Difícil|Difícil|Schwer|Difficile
Défi|Challenge|Desafio|Reto|Serie|Sfida
Dernier score|Last score|Último placar|Últimos puntos|Zuletzt|Ultimi punti
Record|Best|Recorde|Récord|Rekord|Record
▶ Jouer|▶ Play|▶ Jogar|▶ Jugar|▶ Spielen|▶ Gioca
▶ Reprendre|▶ Resume|▶ Continuar|▶ Seguir|▶ Weiter|▶ Riprendi
↻ Rejouer|↻ Replay|↻ Repetir|↻ Repetir|↻ Nochmal|↻ Rigioca
Nouvelle partie|New game|Novo jogo|Nueva partida|Neues Spiel|Nuova partita
Remplacer ta partie ?|Replace your saved game?|Substituir o jogo salvo?|¿Reemplazar tu partida?|Spielstand ersetzen?|Sostituire la partita?
Annuler|Cancel|Cancelar|Cancelar|Abbrechen|Annulla
Sauvegarder et quitter|Save and quit|Salvar e sair|Guardar y salir|Speichern & Ende|Salva ed esci
Menu|Menu|Menu|Menú|Menü|Menu
Pause|Pause|Pausa|Pausa|Pause|Pausa
Mesure en cours|Measuring|Medindo|Midiendo|Messung läuft|Misurazione
WebGL 2 (logiciel)|WebGL 2 (software)|WebGL 2 (software)|WebGL 2 (software)|WebGL 2 (Software)|WebGL 2 (software)
Activer le son|Sound on|Ativar som|Activar sonido|Ton an|Attiva audio
Couper le son|Mute|Silenciar|Silenciar|Ton aus|Disattiva audio
Changer de maison|Change house|Mudar de casa|Cambiar de casa|Haus wechseln|Cambia casa
🌙 Nuit|🌙 Night|🌙 Noite|🌙 Noche|🌙 Nacht|🌙 Notte
☀️ Jour|☀️ Day|☀️ Dia|☀️ Día|☀️ Tag|☀️ Giorno
🏡 Villa|🏡 Villa|🏡 Vila|🏡 Villa|🏡 Villa|🏡 Villa
🤖 Maison des robots|🤖 Robot house|🤖 Casa dos robôs|🤖 Casa de robots|🤖 Roboterhaus|🤖 Casa dei robot
🏰 Château|🏰 Castle|🏰 Castelo|🏰 Castillo|🏰 Burg|🏰 Castello
🐠 Aquarium|🐠 Aquarium|🐠 Aquário|🐠 Acuario|🐠 Aquarium|🐠 Acquario
Toutes les pièces · {0} s au départ · Sans fin|All coins · {0} s to start · Endless|Todas as moedas · {0} s no início · Sem fim|Todas las monedas · {0} s al inicio · Sin fin|Alle Münzen · Start mit {0} s · Endlos|Tutte le monete · {0} s iniziali · Senza fine
1 niveau|1 floor|1 andar|1 planta|1 Etage|1 piano
{0} niveaux|{0} floors|{0} andares|{0} plantas|{0} Etagen|{0} piani
pièces|coins|moedas|monedas|Münzen|monete
points|points|pontos|puntos|Punkte|punti
pts|pts|pts|pts|Pkt.|pt
Maison|House|Casa|Casa|Haus|Casa
Maison {0} réussie !|House {0} cleared!|Casa {0} concluída!|¡Casa {0} superada!|Haus {0} geschafft!|Casa {0} superata!
Maison suivante ›|Next house ›|Próxima casa ›|Siguiente casa ›|Nächstes Haus ›|Prossima casa ›
Nouveau record !|New record!|Novo recorde!|¡Nuevo récord!|Neuer Rekord!|Nuovo record!
s restantes|s left|s restantes|s restantes|s übrig|s rimasti
en boutique|in shop|na loja|en tienda|im Laden|nel negozio
Temps écoulé !|Time’s up!|Tempo esgotado!|¡Se acabó el tiempo!|Zeit abgelaufen!|Tempo scaduto!
Attrapé !|Caught!|Pegaram você!|¡Te pillaron!|Erwischt!|Preso!
Toutes les pièces !|All coins!|Todas as moedas!|¡Todas las monedas!|Alle Münzen!|Tutte le monete!
Suivre|Follow|Seguir|Seguir|Folgen|Segui
Plan|Map|Mapa|Mapa|Karte|Mappa
RDC|GF|Térreo|PB|EG|PT
Rez-de-chaussée|Ground floor|Térreo|Planta baja|Erdgeschoss|Piano terra
Étage|Floor|Andar|Planta|Etage|Piano
Change de niveau !|Switch floors!|Mude de andar!|¡Cambia de planta!|Etage wechseln!|Cambia piano!
Encore 1 pièce ici|1 coin left here|Falta 1 moeda aqui|Queda 1 moneda aquí|Noch 1 Münze hier|Ancora 1 moneta qui
pièces ici|coins here|moedas aqui|monedas aquí|Münzen hier|monete qui
Tu es caché !|You’re hidden!|Você se escondeu!|¡Estás a salvo!|Gut versteckt!|Sei al sicuro!
Vite, file !|Run!|Corra!|¡Corre!|Lauf!|Corri!
Espace|Space|Espaço|Espacio|Leertaste|Spazio
On t’entend !|They hear you!|Ouviram você!|¡Te oyen!|Man hört dich!|Ti sentono!
Pas discrets|Quiet steps|Passos leves|Pasos suaves|Leise Schritte|Passi leggeri
Glisse le pouce gauche|Slide your left thumb|Deslize o polegar esquerdo|Desliza el pulgar izquierdo|Linken Daumen bewegen|Muovi il pollice sinistro
Flèches ou ZQSD · Échap pour la pause|Arrows or WASD · Esc to pause|Setas ou WASD · Esc para pausar|Flechas o WASD · Esc para pausa|Pfeile oder WASD · Esc für Pause|Frecce o WASD · Esc per pausa
Sortir|Leave|Sair|Salir|Raus|Esci
Monter|Up|Subir|Subir|Hoch|Sali
Descendre|Down|Descer|Bajar|Runter|Scendi
Conduit|Vent|Duto|Túnel|Schacht|Tubo
Se cacher|Hide|Esconder|Ocultarse|Versteck|Nasconditi
🍌 Poser|🍌 Drop|🍌 Soltar|🍌 Dejar|🍌 Legen|🍌 Posa
Passage secret !|Secret passage!|Passagem secreta!|¡Paso secreto!|Geheimgang!|Passaggio segreto!
Piège posé !|Trap set!|Armadilha pronta!|¡Trampa lista!|Falle bereit!|Trappola pronta!
Il te voit !|They see you!|Ele te vê!|¡Te ve!|Er sieht dich!|Ti vede!
Clé trouvée !|Key found!|Achou a chave!|¡Tienes la llave!|Schlüssel da!|Chiave trovata!
+5 boutique !|+5 shop coins!|+5 na loja!|¡+5 en tienda!|+5 im Laden!|+5 in negozio!
Cherche la clé !|Find the key!|Ache a chave!|¡Busca la llave!|Such den Schlüssel!|Cerca la chiave!
Banane !|Banana!|Banana!|¡Plátano!|Banane!|Banana!
Ça colle !|Sticky!|Grudou!|¡Se pega!|Klebrig!|Appiccicoso!
Vitesse !|Speed!|Velocidade!|¡Velocidad!|Tempo!|Velocità!
Camouflage !|Camouflage!|Camuflagem!|¡Camuflaje!|Tarnung!|Mimetismo!
Aimant !|Magnet!|Ímã!|¡Imán!|Magnet!|Magnete!
Sans bruit !|Silent!|Sem ruído!|¡Silencio!|Lautlos!|Silenzio!
Glissade !|Slip!|Escorregou!|¡Resbalón!|Ausgerutscht!|Scivolone!
Caché !|Hidden!|Escondido!|¡A salvo!|Versteckt!|Nascosto!
Boutique|Shop|Loja|Tienda|Laden|Negozio
Boutique et succès|Shop and badges|Loja e conquistas|Tienda y logros|Laden und Erfolge|Negozio e premi
Animaux|Animals|Animais|Animales|Tiere|Animali
Choisir|Choose|Escolher|Elegir|Wählen|Scegli
Choisi|Selected|Escolhido|Elegido|Gewählt|Scelto
Raton laveur|Raccoon|Guaxinim|Mapache|Waschbär|Procione
Souris|Mouse|Camundongo|Ratón|Maus|Topo
Singe|Monkey|Macaco|Mono|Affe|Scimmia
Renard|Fox|Raposa|Zorro|Fuchs|Volpe
Lapin|Rabbit|Coelho|Conejo|Kaninchen|Coniglio
Panda|Panda|Panda|Panda|Panda|Panda
Fermer|Close|Fechar|Cerrar|Schließen|Chiudi
Costumes|Outfits|Roupas|Trajes|Kostüme|Costumi
Succès|Badges|Conquistas|Logros|Erfolge|Premi
Porté|Wearing|Em uso|En uso|Angezogen|In uso
Porter|Wear|Usar|Usar|Anziehen|Indossa
Acheter|Buy|Comprar|Comprar|Kaufen|Compra
Classique|Classic|Clássico|Clásico|Klassisch|Classico
Couronne|Crown|Coroa|Corona|Krone|Corona
Casquette|Cap|Boné|Gorra|Kappe|Cappello
Chef|Chef|Chef|Chef|Koch|Chef
Grenouille|Frog|Sapo|Rana|Frosch|Rana
Explorateur|Explorer|Explorador|Explorador|Entdecker|Esploratore
Astronaute|Astronaut|Astronauta|Astronauta|Astronaut|Astronauta
Pilote|Pilot|Piloto|Piloto|Pilot|Pilota
Premier butin|First loot|Primeiro tesouro|Primer botín|Erste Beute|Primo bottino
Ramasse ta première pièce.|Find your first coin.|Pegue sua primeira moeda.|Recoge tu primera moneda.|Sammle deine erste Münze.|Prendi la prima moneta.
Cache-cache|Hide and seek|Esconde-esconde|Escondite|Versteckspiel|Nascondino
Utilise une cachette.|Use a hiding place.|Use um esconderijo.|Usa un escondite.|Nutze ein Versteck.|Usa un nascondiglio.
Petit courant d’air|A little breeze|Uma brisa|Una brisa|Frische Luft|Brezza
Traverse un conduit.|Travel through a vent.|Atravesse um duto.|Cruza un túnel.|Nutze einen Schacht.|Attraversa un tubo.
Patinage surprise|Surprise slide|Patinação surpresa|Patinaje sorpresa|Rutschpartie|Pattinaggio
Fais glisser un propriétaire.|Make a neighbor slip.|Faça o vizinho escorregar.|Haz resbalar al vecino.|Lass den Nachbarn ausrutschen.|Fai scivolare il vicino.
As des clés|Key master|Mestre das chaves|As de llaves|Schlüsselprofi|Asso delle chiavi
Ouvre un coffre-fort.|Open a safe.|Abra um cofre.|Abre una caja fuerte.|Öffne einen Tresor.|Apri una cassaforte.
Oiseau de nuit|Night owl|Coruja|Ave nocturna|Nachteule|Nottambulo
Ramasse 10 pièces dans une maison de nuit.|Collect 10 coins in one house at night.|Pegue 10 moedas numa casa à noite.|Recoge 10 monedas en una casa de noche.|Sammle nachts 10 Münzen in einem Haus.|Prendi 10 monete in una casa di notte.
Sans en laisser une|Every last one|Todas elas|Sin dejar ni una|Alle erwischt|Proprio tutte
Ramasse toutes les pièces d’une maison.|Collect every coin in a house.|Pegue todas as moedas de uma casa.|Recoge todas las monedas de una casa.|Sammle alle Münzen in einem Haus.|Prendi tutte le monete di una casa.
Triplé|Hat trick|Triplo|Triplete|Dreierpack|Tripletta
Termine la troisième maison du Défi.|Beat house 3 in Challenge.|Complete a casa 3 no Desafio.|Supera la casa 3 del Reto.|Schaffe Haus 3 in der Serie.|Completa la casa 3 nella Sfida.
Sauvegarde indisponible sur ce navigateur.|This browser cannot save your game.|Este navegador não pode salvar o jogo.|Este navegador no puede guardar la partida.|Speichern im Browser nicht möglich.|Questo browser non può salvare.
Comment jouer|How to play|Como jogar|Cómo jugar|Spielanleitung|Come giocare
À toi de jouer !|Your turn!|Sua vez!|¡Te toca!|Du bist dran!|Tocca a te!
Compris !|Got it!|Entendi!|¡Entendido!|Alles klar!|Capito!
Glisse ton pouce gauche sur le joystick. Relâche pour t’arrêter.|Slide your left thumb on the joystick. Release to stop.|Deslize o polegar esquerdo no controle. Solte para parar.|Desliza el pulgar izquierdo sobre el mando. Suelta para parar.|Bewege den Stick mit dem linken Daumen. Zum Anhalten loslassen.|Muovi il joystick con il pollice sinistro. Lascia per fermarti.
Touche le bouton de droite|Tap the right button|Toque no botão direito|Toca el botón derecho|Tippe auf die rechte Taste|Tocca il tasto destro
Appuie sur Espace|Press Space|Pressione Espaço|Pulsa Espacio|Drücke die Leertaste|Premi Spazio
près des escaliers, du lit, du canapé, de l’armoire, des WC ou du lavabo. Cache-toi quand personne ne regarde !|near stairs, beds, sofas, closets, toilets or sinks. Hide when nobody is looking!|perto da escada, cama, sofá, armário, vaso ou pia. Esconda-se quando ninguém estiver olhando!|cerca de escaleras, camas, sofás, armarios, inodoros o lavabos. ¡Escóndete cuando nadie mire!|an Treppen, Betten, Sofas, Schränken, Toiletten oder Waschbecken. Versteck dich, wenn niemand schaut!|vicino a scale, letti, divani, armadi, WC o lavandini. Nasconditi quando nessuno guarda!
🎵 Touche le menu pour lancer la musique. 🔊 coupe ou remet le son.|🎵 Tap the menu to start music. 🔊 toggles sound.|🎵 Toque no menu para ouvir música. 🔊 liga ou desliga o som.|🎵 Toca el menú para oír música. 🔊 activa o apaga el sonido.|🎵 Tippe für Musik ins Menü. 🔊 schaltet den Ton um.|🎵 Tocca il menu per la musica. 🔊 attiva o spegne il suono.
🪙 Passe sur les pièces avant la fin du temps.|Walk over coins before time runs out.|Passe pelas moedas antes que o tempo acabe.|Pasa por las monedas antes de que se acabe el tiempo.|Sammle Münzen, bevor die Zeit abläuft.|Passa sulle monete prima che scada il tempo.
👀 Évite les cônes jaunes et violets. Rouge ? File derrière un mur avant que le voisin te touche !|👀 Avoid yellow and purple cones. Red? Run behind a wall before the neighbor catches you!|👀 Evite os cones amarelos e roxos. Vermelho? Corra atrás da parede antes que o vizinho te pegue!|👀 Evita los conos amarillos y morados. ¿Rojo? ¡Corre detrás de una pared antes de que te atrapen!|👀 Meide gelbe und lila Lichtkegel. Rot? Lauf hinter eine Wand, bevor der Nachbar dich fängt!|👀 Evita i coni gialli e viola. Rosso? Corri dietro un muro prima che il vicino ti prenda!
🍌 Pose la peau sur son chemin pour le faire glisser pendant 2,5 s.|🍌 Drop a peel in the way to make the neighbor slip for 2.5 s.|🍌 Deixe a casca no caminho para o vizinho escorregar por 2,5 s.|🍌 Deja la piel en su camino para que resbale durante 2,5 s.|🍌 Leg die Schale in den Weg. Der Nachbar rutscht 2,5 s lang.|🍌 Lascia la buccia sul percorso per farlo scivolare per 2,5 s.
↔ Les grilles turquoise sont des raccourcis. Les toiles te ralentissent 2 s.|↔ Teal vents are shortcuts. Webs slow you for 2 s.|↔ Grades turquesa são atalhos. Teias reduzem a velocidade por 2 s.|↔ Las rejillas turquesa son atajos. Las telas te frenan 2 s.|↔ Türkise Gitter sind Abkürzungen. Netze bremsen dich 2 s.|↔ Le grate turchesi sono scorciatoie. Le ragnatele ti rallentano per 2 s.
🔑 Trouve la clé puis le coffre du même étage pour gagner 5 pièces de boutique.|🔑 Find the key and safe on the same floor for 5 shop coins.|🔑 Ache a chave e o cofre no mesmo andar para ganhar 5 moedas da loja.|🔑 Busca la llave y la caja fuerte en la misma planta para ganar 5 monedas de tienda.|🔑 Finde Schlüssel und Tresor auf derselben Etage für 5 Ladenmünzen.|🔑 Trova chiave e cassaforte sullo stesso piano per 5 monete del negozio.
🌙 La nuit, évite les lampes. En Défi, le décor change mais tu gardes ton choix jour ou nuit.|🌙 Dodge flashlights at night. In Challenge the theme changes but day or night stays the same.|🌙 Evite lanternas à noite. No Desafio o tema muda, mas o dia ou a noite continua.|🌙 Evita las linternas de noche. En el Reto cambia la decoración, pero se mantiene el día o la noche.|🌙 Meide nachts das Licht. In der Serie wechselt das Dekor, Tag oder Nacht bleibt gleich.|🌙 Evita le torce di notte. Nella Sfida cambia il tema, ma resta giorno o notte.
🏆 Retrouve tes animaux, tes costumes et tes succès dans la boutique. Chaque rencontre remplit ton album Voisins !|🏆 Find your animals, outfits and badges in the shop. Each encounter fills your Neighbors album!|🏆 Veja seus animais, roupas e conquistas na loja. Cada encontro completa seu álbum Vizinhos!|🏆 Busca tus animales, trajes y logros en la tienda. ¡Cada encuentro llena tu álbum de Vecinos!|🏆 Deine Tiere, Kostüme und Erfolge findest du im Laden. Jede Begegnung füllt dein Nachbarn-Album!|🏆 Trovi animali, costumi e premi in negozio. Ogni incontro riempie il tuo album Vicini!
👂 Le voisin entend de plus en plus loin. Avance doucement ou garde Maj enfoncée. Le chien aboie sans t’attraper. Donne-lui une friandise pour le distraire !|👂 Neighbors hear farther over time. Walk slowly or hold Shift. The dog barks but can’t catch you. Distract him with a treat!|👂 O vizinho ouve cada vez mais longe. Ande devagar ou segure Shift. O cão late, mas não pega você. Distraia-o com um petisco!|👂 El vecino oye cada vez más lejos. Camina despacio o mantén Mayús. El perro ladra pero no te atrapa. ¡Distráelo con una golosina!|👂 Der Nachbar hört immer weiter. Geh langsam oder halte die Umschalttaste. Der Hund bellt, fängt dich aber nicht. Lenk ihn mit einem Leckerli ab!|👂 Il vicino sente sempre più lontano. Cammina piano o tieni premuto Maiusc. Il cane abbaia ma non ti prende. Distrailo con un bocconcino!
🏆 Défi · Ramasse tout pour avancer. Tu gardes tes points. Le temps et le nombre de voisins peuvent changer.|🏆 Challenge · Get every coin to advance. Keep your points. Time and neighbors may change.|🏆 Desafio · Pegue tudo para avançar. Guarde os pontos. O tempo e os vizinhos podem mudar.|🏆 Reto · Recoge todo para avanzar. Conservas tus puntos. El tiempo y los vecinos pueden cambiar.|🏆 Serie · Sammle alles und behalte deine Punkte. Zeit und Nachbarn können sich ändern.|🏆 Sfida · Prendi tutto per avanzare. Mantieni i punti. Tempo e vicini possono cambiare.
⚡ Vitesse · 🕶️ Camouflage · 🧲 Aimant · ⏰ +15 s · 🪶 Pas silencieux 10 s, tu restes visible !|⚡ Speed · 🕶️ Camouflage · 🧲 Magnet · ⏰ +15 s · 🪶 Silent for 10 s, still visible!|⚡ Velocidade · 🕶️ Camuflagem · 🧲 Ímã · ⏰ +15 s · 🪶 Silêncio por 10 s, ainda visível!|⚡ Velocidad · 🕶️ Camuflaje · 🧲 Imán · ⏰ +15 s · 🪶 Silencio 10 s, sigues visible!|⚡ Tempo · 🕶️ Tarnung · 🧲 Magnet · ⏰ +15 s · 🪶 10 s leise, aber sichtbar!|⚡ Velocità · 🕶️ Mimetismo · 🧲 Magnete · ⏰ +15 s · 🪶 Silenzio per 10 s, resti visibile!
Ⅱ Sauvegarde et quitte avec Pause. Reprends sur ce navigateur.|Ⅱ Save and quit from Pause. Resume in this browser.|Ⅱ Salve e saia na pausa. Continue neste navegador.|Ⅱ Guarda y sal desde la pausa. Continúa en este navegador.|Ⅱ In der Pause speichern und beenden. Im selben Browser weiterspielen.|Ⅱ Salva ed esci dalla pausa. Riprendi in questo browser.
`
  .trim()
  .split('\n')
export const help: string[] = []
for (const row of rows) {
  const cells = row.split('|')
  if (
    cells.length !== languages.length ||
    cells.some((v) => !v) ||
    table.has(cells[0])
  )
    throw Error('Translation: ' + cells[0])
  table.set(cells[0], cells)
  if (/^(📺|📦|💎|🎵|🪙|👀|🍌 Pose la|↔|🔑|🌙 La|🏆|👂|⚡|Ⅱ)/u.test(cells[0]))
    help.push(cells[0])
}
