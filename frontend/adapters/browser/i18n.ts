import { Action } from '../../domain/actions.ts'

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
@duel.title|Duel de ratons|Raccoon Duel|Duelo de guaxinins|Duelo de mapaches|Waschbärduell|Duello di procioni
@duel.coop|Coopération|Cooperation|Cooperação|Cooperación|Teamspiel|Cooperazione
@duel.goal|À la dernière pièce ou après {0} min {1} s, celui qui a le plus de pièces gagne. Égalité possible !|Most coins wins at the last coin or after {0} min {1} s. You can tie!|Na última moeda ou após {0} min {1} s, ganha quem tiver mais moedas. Pode haver empate!|Gana quien tenga más al recoger la última moneda o tras {0} min {1} s. ¡Puede haber empate!|Nach der letzten Münze oder nach {0} min {1} s gewinnt, wer mehr hat. Gleichstand ist möglich!|Vince chi ha più monete all’ultima moneta o dopo {0} min {1} s. Si può pareggiare!
@duel.capture|Attrapé ? Tu gardes tes pièces. Retour au départ dans {0} s, puis {1} s de protection.|Caught? Keep your coins. Back at the start in {0} s, then safe for {1} s.|Pegaram você? Guarde as moedas. Volte ao início em {0} s com {1} s de proteção.|¿Te han pillado? Conservas tus monedas. Vuelves al inicio en {0} s con {1} s de protección.|Erwischt? Du behältst deine Münzen. In {0} s zurück zum Start, dann {1} s Schutz.|Ti hanno preso? Tieni le monete. Torni alla partenza tra {0} s con {1} s di protezione.
@duel.power|Chaque bonus est au premier qui le touche. Pas d’horloge !|First to touch a power-up keeps it. No clocks!|Quem toca primeiro fica com o bônus. Sem relógios!|Quien toque primero se lleva el poder. ¡Sin relojes!|Wer den Bonus zuerst berührt, bekommt ihn. Keine Uhren!|Il bonus va a chi lo tocca prima. Niente orologi!
@duel.common|Ramassez ensemble les {0} pièces avant la fin du temps.|Collect all {0} coins together before time runs out.|Juntem as {0} moedas antes do fim do tempo.|Recoged las {0} monedas juntos antes de que se agote el tiempo.|Sammelt zusammen alle {0} Münzen, bevor die Zeit abläuft.|Raccogliete insieme tutte le {0} monete prima dello scadere del tempo.
@duel.you|Toi|You|Você|Tú|Du|Tu
@duel.rival|Adversaire|Opponent|Adversário|Rival|Gegenüber|Avversario
@duel.left|Reste|Left|Restam|Quedan|Übrig|Rimaste
@duel.back|Retour dans {0} s|Back in {0} s|Volta em {0} s|Vuelve en {0} s|Zurück in {0} s|Ritorno tra {0} s
@duel.safe|Protection {0} s|Safe for {0} s|Proteção {0} s|Protección {0} s|Schutz {0} s|Protezione {0} s
@duel.win|Tu as gagné !|You win!|Você venceu!|¡Has ganado!|Du gewinnst!|Hai vinto!
@duel.loss|Ton ami a gagné !|Your friend wins!|Seu amigo venceu!|¡Ha ganado tu amigo!|Dein Freund gewinnt!|Ha vinto il tuo amico!
@duel.draw|Égalité !|It’s a tie!|Empate!|¡Empate!|Unentschieden!|Pareggio!
@duel.forfeit|Victoire par forfait|Win by forfeit|Vitória por desistência|Victoria por abandono|Sieg durch Aufgabe|Vittoria per abbandono
@duel.quit|Abandonner|Give up|Desistir|Abandonar|Aufgeben|Ritirati
@duel.confirm|Si tu quittes, ton ami gagne. Tu gardes tes pièces.|If you leave, your friend wins. You keep your coins.|Se sair, seu amigo vence. Você mantém as moedas.|Si sales, gana tu amigo. Conservas tus monedas.|Wenn du gehst, gewinnt dein Freund. Du behältst deine Münzen.|Se esci, vince il tuo amico. Tieni le tue monete.
@duel.again|Revanche|Rematch|Revanche|Revancha|Revanche|Rivincita
@duel.room|Retour au salon|Back to room|Voltar à sala|Volver a la sala|Zurück zum Raum|Torna alla stanza
@duel.coins|Dernière pièce ramassée !|Last coin collected!|Última moeda coletada!|¡Última moneda recogida!|Letzte Münze eingesammelt!|Ultima moneta raccolta!
@duel.news|Les inséparables|Best buddies|Inseparáveis|Inseparables|Unzertrennlich|Inseparabili
@duel.news.play|Défie un ami en Duel de ratons dans un salon privé !|Challenge a friend to a private Raccoon Duel!|Desafie um amigo para um Duelo de guaxinins em uma sala privada!|¡Reta a un amigo a un Duelo de mapaches en una sala privada!|Fordere einen Freund zum privaten Waschbärduell heraus!|Sfida un amico a un Duello di procioni in una stanza privata!
@duel.news.hud|En Duel, compare vos deux scores et demande une revanche.|In a Duel, compare both scores and ask for a rematch.|No duelo, compare os placares e peça revanche.|En el duelo, compara las puntuaciones y pide la revancha.|Vergleiche im Duell beide Punktestände und fordere eine Revanche.|Nel duello confronta i punteggi e chiedi la rivincita.
@duel.news.jet|Dans l’Aquarium, la flèche montre où le jet te pousse.|In the Aquarium, the arrow shows where the jet pushes you.|No Aquário, a seta mostra para onde o jato empurra você.|En el Acuario, la flecha indica hacia dónde te empuja el chorro.|Im Aquarium zeigt der Pfeil, wohin dich der Wasserstrahl schiebt.|Nell’Acquario, la freccia indica dove ti spinge il getto.
@duel.news.party|Le plateau reste en place quand les ballons arrivent !|The board stays still when balloons arrive!|O tabuleiro fica no lugar quando chegam os balões!|¡El tablero se queda quieto cuando llegan los globos!|Wenn die Ballons kommen, bleibt das Spielfeld an Ort und Stelle!|Il tabellone resta fermo quando arrivano i palloncini!
Nouveautés|What’s new|Novidades|Novedades|Neuigkeiten|Novità
Maisons en folie|Wild houses|Casas malucas|Casas alocadas|Verrückte Häuser|Case pazze
Explore la Pâtisserie et le Magasin de jouets !|Explore the Bakery and Toy Shop!|Explore a Confeitaria e a Loja de brinquedos!|¡Explora la Pastelería y la Juguetería!|Entdecke die Konditorei und den Spielzeugladen!|Esplora la Pasticceria e il Negozio di giocattoli!
Saute sur les trampolines, évite les jets et trouve les passages secrets.|Bounce on trampolines, dodge water jets and find secret passages.|Pule nos trampolins, desvie dos jatos e ache passagens secretas.|Salta en trampolines, esquiva chorros y descubre pasadizos secretos.|Hüpf auf Trampolinen, weich Wasserstrahlen aus und finde Geheimgänge.|Salta sui trampolini, evita i getti e trova i passaggi segreti.
En mode Surprises et en Défi, guette la pluie de pièces et les ballons !|In Surprises and Challenge, look out for coin showers and balloons!|Em Surpresas e no Desafio, fique de olho na chuva de moedas e nos balões!|¡En Sorpresas y en el Reto, busca la lluvia de monedas y los globos!|Achte bei Überraschungen und in der Serie auf Münzregen und Luftballons!|In Sorprese e nella Sfida, cerca la pioggia di monete e i palloncini!
Gagne 15 nouveaux succès dans les six maisons.|Earn 15 new badges across all six houses.|Ganhe 15 novas conquistas nas seis casas.|Consigue 15 logros nuevos en las seis casas.|Sammle in den sechs Häusern 15 neue Erfolge.|Ottieni 15 nuovi premi nelle sei case.
Liens externes|External links|Links externos|Enlaces externos|Externe Links|Link esterni
Nouvel onglet|New tab|Nova aba|Nueva pestaña|Neuer Tab|Nuova scheda
@theme.bakery|🧁 Pâtisserie|🧁 Bakery|🧁 Confeitaria|🧁 Pastelería|🧁 Konditorei|🧁 Pasticceria
@theme.toys|🧸 Magasin de jouets|🧸 Toy Shop|🧸 Loja de brinquedos|🧸 Juguetería|🧸 Spielzeugladen|🧸 Negozio di giocattoli
@theme.auto|🎲 Automatique|🎲 Automatic|🎲 Automático|🎲 Automático|🎲 Automatisch|🎲 Automatico
Surprises|Surprises|Surpresas|Sorpresas|Überraschungen|Sorprese
Des surprises en chemin !|Surprises ahead!|Surpresas a caminho!|¡Sorpresas en camino!|Überraschungen warten!|Sorprese in arrivo!
Normal avec des événements|Normal with events|Normal com eventos|Normal con eventos|Normal mit Ereignissen|Normale con eventi
@action.revealPassage|Révéler|Reveal|Revelar|Revelar|Entdecken|Svela
@action.crossPassage|Traverser|Cross|Atravessar|Cruzar|Durchqueren|Attraversa
@action.jump|Sauter|Jump|Pular|Saltar|Springen|Salta
Réception occupée !|Landing spot taken!|Pouso ocupado!|¡Destino ocupado!|Landeplatz besetzt!|Arrivo occupato!
@ev.soon|Bientôt|Soon|Em breve|Pronto|Bald|Tra poco
@ev.end|Dernières secondes|Last seconds|Últimos segundos|Últimos segundos|Letzte Sekunden|Ultimi secondi
@ev.blackout|Panne de courant|Power cut|Apagão|Apagón|Stromausfall|Blackout
@ev.rain|Pluie de pièces|Coin shower|Chuva de moedas|Lluvia de monedas|Münzregen|Pioggia di monete
@ev.dog|Chien en liberté|Dog on the loose|Cão solto|Perro suelto|Hund unterwegs|Cane libero
@ev.clean|Grand ménage|Clean-up time|Faxina|Gran limpieza|Großputz|Grandi pulizie
@ev.party|Anniversaire|Birthday|Aniversário|Cumpleaños|Geburtstag|Compleanno
@ev.tip.blackout|Avance doucement !|Go slowly!|Vá devagar!|¡Ve despacio!|Geh langsam!|Vai piano!
@ev.tip.rain|Attrape les bonus !|Catch the bonuses!|Pegue os bônus!|¡Atrapa los extras!|Sammle Boni!|Prendi i bonus!
@ev.tip.dog|Trouve une friandise !|Find a treat!|Ache um petisco!|¡Busca una golosina!|Such ein Leckerli!|Cerca un bocconcino!
@ev.tip.clean|Évite les robots !|Dodge the robots!|Desvie dos robôs!|¡Esquiva los robots!|Weich den Robotern aus!|Evita i robot!
@ev.tip.party|Éclate les ballons !|Pop the balloons!|Estoure os balões!|¡Explota los globos!|Lass Ballons platzen!|Scoppia i palloncini!
@mech.vacuum|Laisse passer l’aspirateur.|Let the vacuum pass.|Deixe o aspirador passar.|Deja pasar la aspiradora.|Lass den Saugroboter vorbei.|Lascia passare l’aspirapolvere.
@mech.creak|Marche sur la pointe des pieds sur le parquet.|Tiptoe on the creaky floor.|Passe de mansinho pelo piso de madeira.|Camina de puntillas por el parqué.|Schleich über die knarrenden Dielen.|Vai in punta di piedi sul parquet.
@mech.sleepDog|Chut, le chien dort !|Shh, the dog is asleep!|Psiu, o cão está dormindo!|¡Silencio, el perro duerme!|Psst, der Hund schläft!|Ssh, il cane dorme!
@mech.gate|Regarde les voyants de la porte automatique.|Watch the lights on the automatic door.|Observe as luzes da porta automática.|Mira las luces de la puerta automática.|Achte auf die Lichter der Automatiktür.|Guarda le luci della porta automatica.
@mech.belt|Suis les flèches du tapis pour accélérer.|Follow the belt arrows to speed up.|Siga as setas da esteira para acelerar.|Sigue las flechas de la cinta para acelerar.|Folge den Pfeilen auf dem Band für mehr Tempo.|Segui le frecce sul nastro per accelerare.
@mech.sensor|Évite le faisceau du capteur.|Dodge the sensor beam.|Desvie do feixe do sensor.|Evita el rayo del sensor.|Meide den Sensorstrahl.|Evita il raggio del sensore.
@mech.passage|Cherche un indice pour ouvrir un passage secret.|Look for a clue to open a secret passage.|Procure uma pista para abrir uma passagem secreta.|Busca una pista para abrir un pasadizo secreto.|Such einen Hinweis zum Geheimgang.|Cerca un indizio per aprire un passaggio segreto.
@mech.armor|Attention aux armures, elles tombent avec fracas !|Watch out for armor. It falls with a crash!|Cuidado com as armaduras, elas caem com um estrondo!|¡Cuidado con las armaduras, hacen ruido al caer!|Vorsicht, Rüstungen fallen laut um!|Attenzione, le armature cadono con un gran botto!
@mech.bridge|Pont levé ? Fais le tour !|Bridge up? Go around!|Ponte levantada? Dê a volta!|¿Puente levantado? ¡Da un rodeo!|Brücke oben? Nimm den Umweg!|Ponte alzato? Fai il giro!
@mech.wet|Tourne plus tôt sur le sol glissant.|Turn early on slippery floors.|Vire antes no piso escorregadio.|Gira antes en el suelo resbaladizo.|Bieg auf glattem Boden früher ab.|Curva prima sul pavimento scivoloso.
@mech.jet|Le jet d’eau te pousse ! Attends qu’il s’arrête.|The water jet pushes you! Wait for it to stop.|O jato de água te empurra! Espere ele parar.|¡El chorro de agua te empuja! Espera a que pare.|Der Wasserstrahl schubst dich! Warte, bis er aufhört.|Il getto d’acqua ti spinge! Aspetta che si fermi.
@mech.tunnel|Dans le tunnel, personne ne te voit.|Nobody can see you in the tunnel.|Ninguém vê você no túnel.|Nadie te ve en el túnel.|Im Tunnel sieht dich niemand.|Nel tunnel nessuno ti vede.
@mech.chocolate|Évite le chocolat, il colle aux pattes !|Avoid chocolate. It sticks to your paws!|Evite o chocolate, ele gruda nas patas!|¡Evita el chocolate, se pega a las patas!|Schokolade klebt an den Pfoten!|Evita il cioccolato, si attacca alle zampe!
@mech.flour|La farine laisse des traces. Contourne-la !|Flour leaves tracks. Go around!|Farinha deixa pegadas. Dê a volta!|La harina deja huellas. ¡Rodéala!|Mehl hinterlässt Spuren. Geh außen herum!|La farina lascia impronte. Aggirala!
@mech.car|Laisse filer les petites voitures.|Let the toy cars zip by.|Deixe os carrinhos passarem.|Deja pasar los cochecitos.|Lass die Spielzeugautos vorbei.|Lascia passare le macchinine.
@mech.train|Attends le dernier wagon pour traverser.|Cross after the last train car.|Atravesse depois do último vagão.|Cruza tras el último vagón.|Warte auf den letzten Wagen.|Attraversa dopo l’ultimo vagone.
@mech.spring|Utilise le trampoline pour sauter.|Use the trampoline to jump.|Use o trampolim para pular.|Usa el trampolín para saltar.|Spring mit dem Trampolin.|Usa il trampolino per saltare.
@award.quietFloor|Pas un bruit|Not a sound|Nem um ruído|Ni un ruido|Kein Laut|Senza far rumore
@award.tip.quietFloor|Traverse le parquet sans le faire grincer.|Cross the floor without a creak.|Atravesse o piso sem fazê-lo ranger.|Cruza el parqué sin que cruja.|Überquere die Dielen ohne Knarren.|Attraversa il parquet senza farlo scricchiolare.
@award.sleepDog|Dors bien|Sleep tight|Bons sonhos|Dulces sueños|Schlaf gut|Sogni d’oro
@award.tip.sleepDog|Passe près du chien sans le réveiller.|Pass the dog without waking it up.|Passe perto do cão sem acordá-lo.|Pasa junto al perro sin despertarlo.|Geh am Hund vorbei, ohne ihn zu wecken.|Passa accanto al cane senza svegliarlo.
@award.laser|Entre les lasers|Between the lasers|Entre os lasers|Entre los láseres|Zwischen den Lasern|Tra i laser
@award.tip.laser|Traverse la zone sans alerter le capteur.|Cross the area without tripping the sensor.|Atravesse a área sem ativar o sensor.|Cruza la zona sin activar el sensor.|Durchquere den Bereich unbemerkt vom Sensor.|Attraversa la zona senza attivare il sensore.
@award.royal|Passage de roi|Royal shortcut|Atalho real|Atajo real|Königsweg|Scorciatoia reale
@award.tip.royal|Découvre un passage secret.|Discover a secret passage.|Descubra uma passagem secreta.|Descubre un pasadizo secreto.|Entdecke einen Geheimgang.|Scopri un passaggio segreto.
@award.armor|Quelle pagaille !|What a mess!|Que bagunça!|¡Qué lío!|So ein Chaos!|Che disastro!
@award.tip.armor|Fais tomber une armure.|Knock over a suit of armor.|Derrube uma armadura.|Derriba una armadura.|Wirf eine Rüstung um.|Fai cadere un’armatura.
@award.fish|Comme un poisson|Like a fish|Como um peixe|Como pez en el agua|Wie ein Fisch|Come un pesce
@award.tip.fish|Traverse tout un tunnel.|Go all the way through a tunnel.|Atravesse um túnel inteiro.|Atraviesa un túnel entero.|Geh durch einen ganzen Tunnel.|Attraversa tutto un tunnel.
@award.chocolate|Pattes chocolatées|Chocolate paws|Patas de chocolate|Patas de chocolate|Schokopfoten|Zampe di cioccolato
@award.tip.chocolate|Traverse le chocolat puis termine la maison.|Cross the chocolate and finish the house.|Atravesse o chocolate e complete a casa.|Cruza el chocolate y completa la casa.|Lauf durch Schokolade und schließe das Haus ab.|Passa nel cioccolato e completa la casa.
@award.flour|Tout en farine|Covered in flour|Cheio de farinha|Cubierto de harina|Voller Mehl|Tutto infarinato
@award.tip.flour|Sème le détective après avoir laissé des traces de farine.|Lose the detective after leaving flour tracks.|Despiste o detetive após deixar pegadas de farinha.|Despista al detective tras dejar huellas de harina.|Schüttle den Detektiv nach einer Mehlspur ab.|Semina il detective dopo aver lasciato impronte di farina.
@award.train|Attention au train !|Watch the train!|Cuidado com o trem!|¡Cuidado con el tren!|Achtung, Zug!|Occhio al treno!
@award.tip.train|Traverse après le dernier wagon.|Cross after the last carriage.|Atravesse após o último vagão.|Cruza después del último vagón.|Überquere die Gleise nach dem letzten Wagen.|Passa dopo l’ultimo vagone.
@award.jump|Quel bond !|What a leap!|Que salto!|¡Qué salto!|Was für ein Sprung!|Che salto!
@award.tip.jump|Réussis ton atterrissage après un saut.|Land safely after a jump.|Pouse bem depois de um salto.|Aterriza bien después de un salto.|Lande sicher nach einem Sprung.|Atterra bene dopo un salto.
@award.stars|Sous les étoiles|Under the stars|Sob as estrelas|Bajo las estrellas|Unter den Sternen|Sotto le stelle
@award.tip.stars|Termine une maison pendant la panne.|Finish a house during a power cut.|Complete uma casa durante um apagão.|Completa una casa durante un apagón.|Schließe ein Haus beim Stromausfall ab.|Completa una casa durante il blackout.
@award.pockets|Plein les poches|Full pockets|Bolsos cheios|Bolsillos llenos|Volle Taschen|Tasche piene
@award.tip.pockets|Ramasse 3 bonus dans la même pluie.|Collect 3 bonuses in one coin shower.|Pegue 3 bônus na mesma chuva.|Recoge 3 extras en la misma lluvia.|Sammle 3 Boni im selben Münzregen.|Raccogli 3 bonus nella stessa pioggia.
@award.birthday|Joyeux anniversaire !|Happy birthday!|Feliz aniversário!|¡Feliz cumpleaños!|Alles Gute zum Geburtstag!|Buon compleanno!
@award.tip.birthday|Éclate 3 ballons à la même fête.|Pop 3 balloons at one party.|Estoure 3 balões na mesma festa.|Explota 3 globos en la misma fiesta.|Lass 3 Ballons auf einer Party platzen.|Fai scoppiare 3 palloncini alla stessa festa.
@award.explorer|Grand explorateur|Great explorer|Grande explorador|Gran explorador|Großer Entdecker|Grande esploratore
@award.tip.explorer|Termine une maison de chaque thème.|Finish a house in every theme.|Complete uma casa de cada tema.|Completa una casa de cada tema.|Schließe zu jedem Thema ein Haus ab.|Completa una casa per ogni tema.
@award.surprise|Roi des surprises|King of surprises|Rei das surpresas|Rey de las sorpresas|König der Überraschungen|Re delle sorprese
@award.tip.surprise|Gagne en mode Surprises après au moins un événement.|Win in Surprises after at least one event.|Vença em Surpresas após pelo menos um evento.|Gana en Sorpresas tras al menos un evento.|Gewinne bei Überraschungen nach mindestens einem Ereignis.|Vinci in Sorprese dopo almeno un evento.
🎈 En Surprises et en Défi, guette les annonces. Les ballons et la pluie de pièces rapportent des bonus de boutique. Tu peux les ignorer.|🎈 Watch for alerts in Surprises and Challenge. Balloons and coin showers give optional shop bonuses.|🎈 Preste atenção aos avisos em Surpresas e no Desafio. Balões e chuvas de moedas dão bônus opcionais da loja.|🎈 Fíjate en los avisos en Sorpresas y en el Reto. Los globos y la lluvia de monedas dan extras opcionales para la tienda.|🎈 Achte bei Überraschungen und in der Serie auf Hinweise. Ballons und Münzregen bringen freiwillige Ladenboni.|🎈 Fai attenzione agli avvisi in Sorprese e nella Sfida. I palloncini e la pioggia di monete danno bonus facoltativi per il negozio.
🏠 Chaque maison a ses astuces. Utilise le bouton d’action ou Espace pour sauter, révéler un passage ou traverser un tunnel.|🏠 Each house has its tricks. Use the action button or Space to jump, reveal a passage or cross a tunnel.|🏠 Cada casa tem seus truques. Use o botão de ação ou Espaço para pular, revelar uma passagem ou atravessar um túnel.|🏠 Cada casa tiene sus trucos. Usa el botón de acción o Espacio para saltar, revelar un pasadizo o cruzar un túnel.|🏠 Jedes Haus hat seine Tricks. Mit Aktion oder der Leertaste springst du, entdeckst Geheimgänge oder durchquerst Tunnel.|🏠 Ogni casa ha i suoi trucchi. Usa il tasto azione o Spazio per saltare, svelare un passaggio o attraversare un tunnel.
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
@action.feedDog|Donner la friandise|Give treat|Dar petisco|Dar golosina|Leckerli geben|Dai bocconcino
Merci !|Thanks!|Obrigado!|¡Gracias!|Danke!|Grazie!
Trouvé !|Found you!|Achei!|¡Te encontré!|Gefunden!|Trovato!
@award.tiptoe|Sur la pointe des pieds|On tiptoe|Na ponta dos pés|De puntillas|Auf Zehenspitzen|In punta di piedi
@award.tip.tiptoe|Passe près du dormeur sans le réveiller.|Sneak past the sleepyhead without waking him.|Passe perto do dorminhoco sem acordá-lo.|Pasa cerca del dormilón sin despertarlo.|Schleich an der Schlafmütze vorbei, ohne sie zu wecken.|Passa accanto al dormiglione senza svegliarlo.
@award.noTracks|Sans laisser de traces|Without a trace|Sem deixar rastros|Sin dejar rastro|Spurlos weg|Senza lasciare tracce
@award.tip.noTracks|Sème le détective.|Lose the detective.|Despiste o detetive.|Despista al detective.|Schüttle den Detektiv ab.|Semina il detective.
@award.outRun|À bout de souffle|Out of breath|Sem fôlego|Sin aliento|Außer Atem|Senza fiato
@award.tip.outRun|Échappe au sprint du sportif.|Get away when the athlete sprints.|Escape da arrancada do atleta.|Escapa del esprint del deportista.|Entkomme dem Sportler beim Sprint.|Sfuggi allo scatto dello sportivo.
@award.unseen|Pas vu, pas pris|Unseen, uncaught|Ninguém me viu|No me has visto|Knapp entwischt|Nessuno mi ha visto
@award.tip.unseen|Quitte ta cachette avant son inspection.|Leave your hiding place before Granny checks it.|Saia do esconderijo antes que a vovó olhe.|Sal del escondite antes de que la abuela lo revise.|Verlass dein Versteck, bevor die Oma nachsieht.|Esci dal nascondiglio prima che la nonna controlli.
@award.worksite|En plein chantier|Work in progress|Em obras|En obras|Baustelle|Lavori in corso
@award.tip.worksite|Prends une pièce pendant que le bricoleur désamorce un piège.|Grab a coin while the handyman disarms a trap.|Pegue uma moeda enquanto o faz-tudo desarma uma armadilha.|Recoge una moneda mientras el manitas desactiva una trampa.|Hol dir eine Münze, während der Tüftler eine Falle entschärft.|Prendi una moneta mentre il tuttofare disattiva una trappola.
@award.goodDog|Bon toutou|Good boy|Bom garoto|Buen perrito|Braver Hund|Bravo cagnolino
@award.tip.goodDog|Donne une friandise au chien.|Give the dog a treat.|Dê um petisco ao cão.|Dale una golosina al perro.|Gib dem Hund ein Leckerli.|Dai un bocconcino al cane.
@award.district|Tout le quartier|The whole neighborhood|Toda a vizinhança|Todo el barrio|Die ganze Nachbarschaft|Tutto il quartiere
@award.tip.district|Rencontre tous les personnages.|Meet all the characters.|Conheça todos os personagens.|Conoce a todos los personajes.|Triff alle Figuren.|Incontra tutti i personaggi.
@award.pair|Sacré duo|Quite a pair|Que dupla|Vaya pareja|Starkes Duo|Che coppia
@award.tip.pair|Gagne face à deux voisins différents.|Beat two different neighbors in one house.|Vença dois vizinhos diferentes na mesma casa.|Gana contra dos vecinos distintos en la misma casa.|Besiege zwei verschiedene Nachbarn in einem Haus.|Vinci contro due vicini diversi nella stessa casa.
@action.turnOnTv|Allumer la TV|Turn on TV|Ligar TV|Encender TV|TV an|Accendi TV
@action.setAlarm|Régler le réveil|Set alarm|Programar alarme|Poner alarma|Wecker stellen|Punta la sveglia
@action.wearBox|Se déguiser|Wear box|Usar caixa|Usar caja|Karton an|Usa scatola
@action.leaveBox|Quitter le carton|Leave box|Sair da caixa|Salir de la caja|Karton aus|Esci dalla scatola
@action.takeSoap|Prendre le savon|Take soap|Pegar sabão|Coger jabón|Seife nehmen|Prendi sapone
@action.takeToy|Prendre la peluche|Take toy|Pegar ursinho|Coger peluche|Teddy nehmen|Prendi peluche
@action.dropToy|Poser la peluche|Drop toy|Soltar ursinho|Soltar peluche|Teddy ablegen|Posa peluche
@action.spreadSoap|Savonner|Spread soap|Ensaboar|Enjabonar|Einseifen|Insapona
@action.takeTreasure|Trésor|Treasure|Tesouro|Tesoro|Schatz|Tesoro
Maison secrète|Secret house|Casa secreta|Casa secreta|Geheimhaus|Casa segreta
Mission du jour|Daily mission|Missão do dia|Misión del día|Tagesmission|Missione del giorno
@mission.coins|Ramasse 10 pièces|Collect 10 coins|Pegue 10 moedas|Recoge 10 monedas|Sammle 10 Münzen|Raccogli 10 monete
@mission.hides|Cache-toi 2 fois|Hide twice|Esconda-se 2 vezes|Escóndete 2 veces|Verstecke dich zweimal|Nasconditi 2 volte
@mission.tricks|Fais 3 bêtises|Play 3 pranks|Faça 3 travessuras|Haz 3 travesuras|Spiele 3 Streiche|Fai 3 scherzi
@mission.trap|Piège un voisin|Trap a neighbor|Pegue um vizinho na armadilha|Atrapa a un vecino|Stelle eine Falle|Intrappola un vicino
Défi réussi !|Challenge complete!|Desafio concluído!|¡Reto conseguido!|Aufgabe geschafft!|Sfida superata!
Mission réussie !|Mission complete!|Missão cumprida!|¡Misión cumplida!|Mission geschafft!|Missione compiuta!
@award.sneak|Ni vu ni connu|Out of sight|Bem escondido|Bien escondido|Gut versteckt|Ben nascosto
@award.tip.sneak|Cache-toi deux fois dans une maison.|Hide twice in one house.|Esconda-se duas vezes na mesma casa.|Escóndete dos veces en una casa.|Verstecke dich zweimal im selben Haus.|Nasconditi due volte in una casa.
@award.escape|Insaisissable|Slippery paws|Escorregadio|Escurridizo|Flinke Pfoten|Sfuggente
@award.tip.escape|Sème tes poursuivants.|Lose your pursuers.|Despiste quem te persegue.|Despista a tus perseguidores.|Schüttle deine Verfolger ab.|Semina chi ti insegue.
@award.joker|Farceur|Prankster|Travesso|Bromista|Schelm|Burlone
@award.tip.joker|Fais trois bêtises dans une maison.|Play three pranks in one house.|Faça três travessuras na mesma casa.|Haz tres travesuras en una casa.|Spiele drei Streiche im selben Haus.|Fai tre scherzi in una casa.
@award.secret|Pépite|Gold nugget|Pepita|Pepita|Goldstück|Pepita
@award.tip.secret|Trouve le trésor d’une maison secrète.|Find treasure in a secret house.|Ache o tesouro de uma casa secreta.|Encuentra el tesoro de una casa secreta.|Finde den Schatz im Geheimhaus.|Trova il tesoro in una casa segreta.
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
@theme.villa|🏡 Villa|🏡 Villa|🏡 Vila|🏡 Villa|🏡 Villa|🏡 Villa
@theme.robots|🤖 Maison des robots|🤖 Robot house|🤖 Casa dos robôs|🤖 Casa de robots|🤖 Roboterhaus|🤖 Casa dei robot
@theme.castle|🏰 Château|🏰 Castle|🏰 Castelo|🏰 Castillo|🏰 Burg|🏰 Castello
@theme.aquarium|🐠 Aquarium|🐠 Aquarium|🐠 Aquário|🐠 Acuario|🐠 Aquarium|🐠 Acquario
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
@action.leaveHiding|Sortir|Leave|Sair|Salir|Raus|Esci
@action.goUp|Monter|Up|Subir|Subir|Hoch|Sali
@action.goDown|Descendre|Down|Descer|Bajar|Runter|Scendi
@action.useVent|Conduit|Vent|Duto|Túnel|Schacht|Tubo
@action.hide|Se cacher|Hide|Esconder|Ocultarse|Versteck|Nasconditi
@action.dropPeel|🍌 Poser|🍌 Drop|🍌 Soltar|🍌 Dejar|🍌 Legen|🍌 Posa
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
@animal.raccoon|Raton laveur|Raccoon|Guaxinim|Mapache|Waschbär|Procione
@animal.mouse|Souris|Mouse|Camundongo|Ratón|Maus|Topo
@animal.monkey|Singe|Monkey|Macaco|Mono|Affe|Scimmia
@animal.fox|Renard|Fox|Raposa|Zorro|Fuchs|Volpe
@animal.rabbit|Lapin|Rabbit|Coelho|Conejo|Kaninchen|Coniglio
@animal.panda|Panda|Panda|Panda|Panda|Panda|Panda
Fermer|Close|Fechar|Cerrar|Schließen|Chiudi
Costumes|Outfits|Roupas|Trajes|Kostüme|Costumi
Succès|Badges|Conquistas|Logros|Erfolge|Premi
Porté|Wearing|Em uso|En uso|Angezogen|In uso
Porter|Wear|Usar|Usar|Anziehen|Indossa
Acheter|Buy|Comprar|Comprar|Kaufen|Compra
@costume.classic|Classique|Classic|Clássico|Clásico|Klassisch|Classico
@costume.ninja|Ninja|Ninja|Ninja|Ninja|Ninja|Ninja
@costume.crown|Couronne|Crown|Coroa|Corona|Krone|Corona
@costume.cap|Casquette|Cap|Boné|Gorra|Kappe|Cappello
@costume.chef|Chef|Chef|Chef|Chef|Koch|Chef
@costume.frog|Grenouille|Frog|Sapo|Rana|Frosch|Rana
@costume.explorer|Explorateur|Explorer|Explorador|Explorador|Entdecker|Esploratore
@costume.dj|DJ|DJ|DJ|DJ|DJ|DJ
@costume.dino|Dino|Dino|Dino|Dino|Dino|Dino
@costume.astronaut|Astronaute|Astronaut|Astronauta|Astronauta|Astronaut|Astronauta
@costume.pilot|Pilote|Pilot|Piloto|Piloto|Pilot|Pilota
@award.coin|Premier butin|First loot|Primeiro tesouro|Primer botín|Erste Beute|Primo bottino
@award.tip.coin|Ramasse ta première pièce.|Find your first coin.|Pegue sua primeira moeda.|Recoge tu primera moneda.|Sammle deine erste Münze.|Prendi la prima moneta.
@award.hide|Cache-cache|Hide and seek|Esconde-esconde|Escondite|Versteckspiel|Nascondino
@award.tip.hide|Utilise une cachette.|Use a hiding place.|Use um esconderijo.|Usa un escondite.|Nutze ein Versteck.|Usa un nascondiglio.
@award.vent|Petit courant d’air|A little breeze|Uma brisa|Una brisa|Frische Luft|Brezza
@award.tip.vent|Traverse un conduit.|Travel through a vent.|Atravesse um duto.|Cruza un túnel.|Nutze einen Schacht.|Attraversa un tubo.
@award.slip|Patinage surprise|Surprise slide|Patinação surpresa|Patinaje sorpresa|Rutschpartie|Pattinaggio
@award.tip.slip|Fais glisser un propriétaire.|Make a neighbor slip.|Faça o vizinho escorregar.|Haz resbalar al vecino.|Lass den Nachbarn ausrutschen.|Fai scivolare il vicino.
@award.chest|As des clés|Key master|Mestre das chaves|As de llaves|Schlüsselprofi|Asso delle chiavi
@award.tip.chest|Ouvre un coffre-fort.|Open a safe.|Abra um cofre.|Abre una caja fuerte.|Öffne einen Tresor.|Apri una cassaforte.
@award.night|Oiseau de nuit|Night owl|Coruja|Ave nocturna|Nachteule|Nottambulo
@award.tip.night|Ramasse 10 pièces dans une maison de nuit.|Collect 10 coins in one house at night.|Pegue 10 moedas numa casa à noite.|Recoge 10 monedas en una casa de noche.|Sammle nachts 10 Münzen in einem Haus.|Prendi 10 monete in una casa di notte.
@award.clear|Sans en laisser une|Every last one|Todas elas|Sin dejar ni una|Alle erwischt|Proprio tutte
@award.tip.clear|Ramasse toutes les pièces d’une maison.|Collect every coin in a house.|Pegue todas as moedas de uma casa.|Recoge todas las monedas de una casa.|Sammle alle Münzen in einem Haus.|Prendi tutte le monete di una casa.
@award.challenge|Triplé|Hat trick|Triplo|Triplete|Dreierpack|Tripletta
@award.tip.challenge|Termine la troisième maison du Défi.|Beat house 3 in Challenge.|Complete a casa 3 no Desafio.|Supera la casa 3 del Reto.|Schaffe Haus 3 in der Serie.|Completa la casa 3 nella Sfida.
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
  // An explicit key keeps the French translation independent of the identifier.
  const key = cells[0].startsWith('@') ? cells.shift()!.slice(1) : cells[0]
  if (
    !key ||
    cells.length !== languages.length ||
    cells.some((v) => !v) ||
    table.has(key)
  )
    throw Error('Translation: ' + key)
  table.set(key, cells)
  if (key === 'Fermer') table.set(Action.closeDoor, cells)
  if (/^(🎈|🏠|📺|📦|💎|🎵|🪙|👀|🍌 Pose la|↔|🔑|🌙 La|🏆|👂|⚡|Ⅱ)/u.test(key))
    help.push(key)
}
