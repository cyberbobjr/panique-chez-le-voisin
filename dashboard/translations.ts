import {
  languages,
  setLanguage,
  t as game,
} from '../frontend/adapters/browser/i18n.ts'
const language = setLanguage(
  localStorage.getItem('panique-language') || navigator.language,
)
document.documentElement.lang = language
const index = languages.indexOf(language)
const rows = `
Les poids de 0 à 100 règlent le choix automatique. Le choix manuel reste prioritaire.|Weights from 0 to 100 control automatic selection. Manual choices take priority.|Os pesos de 0 a 100 controlam a seleção automática. A escolha manual tem prioridade.|Los pesos de 0 a 100 controlan la selección automática. La elección manual tiene prioridad.|Gewichte von 0 bis 100 steuern die automatische Auswahl. Die manuelle Auswahl hat Vorrang.|I pesi da 0 a 100 regolano la selezione automatica. La scelta manuale ha la precedenza.
Vérifie les poids des maisons et les paliers.|Check the house weights and tiers.|Verifica os pesos das casas e os níveis.|Revisa los pesos de las casas y los niveles.|Prüfe die Hausgewichte und Stufen.|Controlla i pesi delle case e i livelli.
@houses.density|Densité|Density|Densidade|Densidad|Dichte|Densità
@houses.speed|Mobiles (%)|Moving objects (%)|Objetos móveis (%)|Objetos móviles (%)|Bewegliche Objekte (%)|Oggetti mobili (%)
@houses.range|Portée (cases)|Range (tiles)|Alcance (casas)|Alcance (casillas)|Reichweite (Felder)|Portata (caselle)
@houses.cycle|Cycle (s)|Cycle (s)|Ciclo (s)|Ciclo (s)|Zyklus (s)|Ciclo (s)
@houses.slide|Glissade (%)|Sliding (%)|Deslize (%)|Deslizamiento (%)|Rutschen (%)|Scivolata (%)
@houses.jet|Jet (1/100)|Water jet (1/100)|Jato (1/100)|Chorro (1/100)|Wasserstrahl (1/100)|Getto (1/100)
@houses.sticky|Vitesse collée (%)|Sticky speed (%)|Velocidade com chocolate (%)|Velocidad con chocolate (%)|Tempo mit Schokolade (%)|Velocità con cioccolato (%)
@houses.steps|Pas de farine|Flour steps|Passos de farinha|Pasos de harina|Mehlspuren|Passi nella farina
@houses.delay|Début calme (s)|Quiet start (s)|Início calmo (s)|Inicio tranquilo (s)|Ruhiger Start (s)|Inizio tranquillo (s)
@houses.warning|Annonce (s)|Warning (s)|Aviso (s)|Aviso (s)|Vorwarnung (s)|Avviso (s)
@houses.rest|Accalmie (s)|Rest (s)|Descanso (s)|Descanso (s)|Ruhezeit (s)|Tregua (s)
@houses.duration|Effet hors pluie (s)|Effect except rain (s)|Efeito sem chuva (s)|Efecto salvo lluvia (s)|Effekt außer Regen (s)|Effetto esclusa pioggia (s)
@houses.reward|Gain par objet|Reward per item|Ganho por objeto|Premio por objeto|Gewinn pro Objekt|Premio per oggetto
Poids de 0 à 100. Zéro désactive le voisin. Pour le chien, indique un pourcentage.|Weights from 0 to 100. Zero disables a neighbor. Enter a percentage for the dog.|Pesos de 0 a 100. Zero desativa o vizinho. Para o cão, indica uma percentagem.|Pesos de 0 a 100. Cero desactiva al vecino. Para el perro, indica un porcentaje.|Gewichte von 0 bis 100. Null deaktiviert den Nachbarn. Für den Hund gilt ein Prozentsatz.|Pesi da 0 a 100. Zero disattiva il vicino. Per il cane indica una percentuale.
Le chien accompagne un ou deux voisins et se repose après chaque visite.|The dog joins one or two neighbors and rests for one game after each visit.|O cão acompanha um ou dois vizinhos e descansa uma partida após cada visita.|El perro acompaña a uno o dos vecinos y descansa una partida después de cada visita.|Der Hund begleitet ein oder zwei Nachbarn und setzt nach jedem Besuch eine Runde aus.|Il cane accompagna uno o due vicini e riposa per una partita dopo ogni visita.
Sommeil|Sleep|Sono|Sueño|Schlaf|Sonno
Sprint|Sprint|Arranque|Esprint|Sprint|Scatto
Récupération|Recovery|Recuperação|Recuperación|Erholung|Recupero
Empreintes|Footprints|Pegadas|Huellas|Fußspuren|Impronte
Odeurs|Scents|Cheiros|Olores|Gerüche|Odori
Inspection|Inspection|Inspeção|Inspección|Kontrolle|Ispezione
Désamorçage|Disarming|Desarme|Desactivación|Entschärfen|Disinnesco
Active au moins un voisin par mode dès la première maison.|Enable at least one neighbor per mode from the first house.|Ativa pelo menos um vizinho por modo desde a primeira casa.|Activa al menos un vecino por modo desde la primera casa.|Aktiviere ab Haus eins mindestens einen Nachbarn pro Modus.|Attiva almeno un vicino per modalità dalla prima casa.
@balance.title|Parties simples · Solo et coopération|Standard games · Solo and cooperation|Partidas simples · A solo e em cooperação|Partidas normales · Individual y cooperativo|Einzelpartien · Solo und Koop|Partite semplici · In solitaria e in cooperazione
@duel.title|Duel privé|Private Duel|Duelo privado|Duelo privado|Privates Duell|Duello privato
@duel.hint|Un seul voisin poursuit les deux joueurs à la vitesse du mode choisi. En cas de coupure, seul le délai de reconnexion continue de s’écouler.|One neighbor chases both players at the speed set for the selected mode. If a player disconnects, only the reconnection timer keeps running.|Um único vizinho persegue os dois jogadores à velocidade do modo escolhido. Se a ligação cair, só o tempo para voltar a ligar continua a contar.|Un solo vecino persigue a ambos jugadores a la velocidad del modo elegido. Si alguien se desconecta, solo sigue corriendo el plazo para volver a conectarse.|Ein Nachbar verfolgt beide Spieler mit dem Tempo des gewählten Modus. Bei Verbindungsabbruch läuft nur die Frist für die erneute Verbindung weiter.|Un solo vicino insegue entrambi i giocatori alla velocità della modalità scelta. In caso di disconnessione scorre solo il tempo per riconnettersi.
@duel.seconds|Durée de la manche|Round duration|Duração da ronda|Duración de la ronda|Rundendauer|Durata del turno
@duel.respawn|Attente après capture|Wait after capture|Espera após a captura|Espera tras la captura|Wartezeit nach dem Fang|Attesa dopo la cattura
@duel.immunity|Protection au retour|Protection on return|Proteção no regresso|Protección al volver|Schutz nach der Rückkehr|Protezione al rientro
@duel.reconnect|Délai de reconnexion|Time to reconnect|Prazo para voltar a ligar|Plazo de reconexión|Frist für die Neuverbindung|Tempo per riconnettersi
@duel.invalid|En Duel, la durée de la manche doit dépasser la somme des temps d’attente et de protection.|The Duel round must last longer than the wait and protection times combined.|A ronda do duelo deve durar mais do que a soma dos tempos de espera e de proteção.|La ronda del duelo debe durar más que la suma de los tiempos de espera y de protección.|Die Duellrunde muss länger dauern als Wartezeit und Schutzzeit zusammen.|Il turno del duello deve durare più della somma dei tempi di attesa e di protezione.
La vitesse de poursuite ne change qu’après détection. La vitesse de patrouille reste la même.|Chase speed changes only after detection. Patrol speed stays the same.|A velocidade de perseguição só muda após a detecção. A velocidade da patrulha não muda.|La velocidad de persecución solo cambia tras la detección. La velocidad de patrulla se mantiene.|Das Verfolgungstempo ändert sich erst nach der Entdeckung. Das Patrouillentempo bleibt gleich.|La velocità di inseguimento cambia solo dopo l’avvistamento. La velocità di pattuglia resta uguale.
Poursuite (%)|Chase (%)|Perseguição (%)|Persecución (%)|Verfolgung (%)|Inseguimento (%)
Requêtes HTTP|HTTP requests|Requisições HTTP|Solicitudes HTTP|HTTP-Anfragen|Richieste HTTP
Requêtes de robots probables|Likely bot requests|Prováveis requisições de bots|Posibles solicitudes de bots|Vermutliche Bot-Anfragen|Probabili richieste di bot
Blocages Cloudflare|Blocked by Cloudflare|Bloqueios do Cloudflare|Bloqueos de Cloudflare|Von Cloudflare blockiert|Blocchi Cloudflare
Données transférées|Data transferred|Dados transferidos|Datos transferidos|Übertragene Daten|Dati trasferiti
Estimations Cloudflare. Les chemins suspects indiquent des robots probables. Les blocages peuvent inclure ces mêmes requêtes.|Cloudflare estimates. Suspicious paths suggest bots. Blocked requests can overlap with these.|Estimativas do Cloudflare. Caminhos suspeitos indicam possíveis bots. Os bloqueios podem incluir essas requisições.|Estimaciones de Cloudflare. Las rutas sospechosas indican posibles bots. Los bloqueos pueden incluir esas solicitudes.|Cloudflare-Schätzungen. Verdächtige Pfade deuten auf Bots hin. Diese Anfragen können auch in den Blockierungen enthalten sein.|Stime Cloudflare. I percorsi sospetti indicano probabili bot. I blocchi possono includere le stesse richieste.
Principaux centres de données|Top data centers|Principais centros de dados|Principales centros de datos|Wichtigste Rechenzentren|Principali data center
Centre|Data center|Centro|Centro|Rechenzentrum|Centro
Parties signalées par le jeu|Games reported by the app|Partidas informadas pelo jogo|Partidas registradas por el juego|Vom Spiel gemeldete Partien|Partite segnalate dal gioco
Trafic indisponible|Traffic unavailable|Tráfego indisponível|Tráfico no disponible|Verkehrsdaten nicht verfügbar|Traffico non disponibile
Trafic|Traffic|Tráfego|Tráfico|Datenverkehr|Traffico
Pour le trafic, vérifie le filtre raton.promptima.app. Dans D1, consulte les lectures, les écritures et le stockage.|Check the raton.promptima.app traffic filter. In D1, view reads, writes and storage.|Confira o filtro de tráfego raton.promptima.app. No D1, veja leituras, gravações e armazenamento.|Comprueba el filtro de tráfico raton.promptima.app. En D1, consulta lecturas, escrituras y almacenamiento.|Prüfe den Verkehrsfilter raton.promptima.app. D1 zeigt Lese- und Schreibzugriffe sowie Speicherplatz.|Verifica il filtro del traffico raton.promptima.app. In D1 controlla letture, scritture e spazio occupato.
Vue générale|Overview|Visão geral|Vista general|Übersicht|Panoramica
Pseudos|Nicknames|Apelidos|Apodos|Spielernamen|Nomi
Pseudo|Nickname|Apelido|Apodo|Spielername|Nome
Période|Period|Período|Período|Zeitraum|Periodo
Profils réservés en ligne. En duo, chaque joueur a ses propres statistiques. La vue générale compte une seule partie.|Online profiles. Both partners get their own stats. The overview counts one game.|Perfis online. Cada jogador da dupla tem suas estatísticas. A visão geral conta uma partida.|Perfiles en línea. Cada jugador tiene sus estadísticas. La vista general cuenta una partida.|Online-Profile. Beide Spieler haben eigene Statistiken. Die Übersicht zählt ein Spiel.|Profili online. Ogni giocatore ha le sue statistiche. La panoramica conta una partita.
Rechercher|Search|Pesquisar|Buscar|Suchen|Cerca
Précédent|Previous|Anterior|Anterior|Zurück|Indietro
Suivant|Next|Próximo|Siguiente|Weiter|Avanti
Aucun pseudo.|No nicknames.|Nenhum apelido.|Sin apodos.|Keine Spielernamen.|Nessun nome.
Suspendu|Suspended|Suspenso|Suspendido|Gesperrt|Sospeso
Actif|Active|Ativo|Activo|Aktiv|Attivo
Expiration|Expires|Expira|Caduca|Ablauf|Scadenza
Suspendre|Suspend|Suspender|Suspender|Sperren|Sospendi
Rétablir|Restore|Restaurar|Restaurar|Freigeben|Ripristina
Supprimer|Delete|Excluir|Eliminar|Löschen|Elimina
La réservation et les statistiques individuelles seront effacées définitivement. Les sauvegardes locales seront conservées.|The reservation and individual stats will be permanently deleted. Local saves are kept.|A reserva e as estatísticas individuais serão excluídas definitivamente. Os jogos locais serão mantidos.|Se borrarán la reserva y las estadísticas individuales para siempre. Se conservan las partidas locales.|Reservierung und persönliche Statistik werden dauerhaft gelöscht. Lokale Spielstände bleiben erhalten.|Prenotazione e statistiche individuali saranno eliminate per sempre. I salvataggi locali restano.
Le pseudo reste réservé. Les modifications et les statistiques individuelles sont suspendues.|The nickname stays reserved. Edits and individual stats are paused.|O apelido continua reservado. Edições e estatísticas individuais ficam suspensas.|El apodo sigue reservado. Se pausan los cambios y las estadísticas individuales.|Der Name bleibt reserviert. Änderungen und persönliche Statistiken werden ausgesetzt.|Il nome resta riservato. Modifiche e statistiche personali sono sospese.
Les modifications et les statistiques individuelles reprennent.|Edits and individual stats resume.|Edições e estatísticas individuais são retomadas.|Se reanudan los cambios y las estadísticas individuales.|Änderungen und persönliche Statistiken sind wieder aktiv.|Modifiche e statistiche personali riprendono.
Administration|Administration|Administração|Administración|Verwaltung|Amministrazione
Ouvrir le jeu|Open game|Abrir jogo|Abrir juego|Spiel öffnen|Apri gioco
Actualiser|Refresh|Atualizar|Actualizar|Aktualisieren|Aggiorna
Utilisation|Usage|Uso|Uso|Nutzung|Utilizzo
Aujourd’hui|Today|Hoje|Hoy|Heute|Oggi
7 jours|7 days|7 dias|7 días|7 Tage|7 giorni
30 jours|30 days|30 dias|30 días|30 Tage|30 giorni
Mode|Mode|Modo|Modo|Modus|Modalità
Départs|Starts|Inícios|Inicios|Starts|Inizi
Reprises|Resumes|Retomadas|Reanudaciones|Fortsetzungen|Riprese
Victoires|Wins|Vitórias|Victorias|Siege|Vittorie
Captures|Catches|Capturas|Capturas|Gefangen|Catture
Temps écoulé|Timeouts|Tempo esgotado|Tiempo agotado|Zeit abgelaufen|Tempo scaduto
Pseudos actifs|Active nicknames|Apelidos ativos|Apodos activos|Aktive Namen|Nomi attivi
Événements reçus en ligne, en UTC. Chaque maison compte séparément. Pseudos actifs à ce jour.|Online events in UTC. Each house counts separately. Currently active nicknames.|Eventos online em UTC. Cada casa conta separadamente. Apelidos ativos hoje.|Eventos en línea en UTC. Cada casa cuenta por separado. Apodos activos hoy.|Online-Ereignisse in UTC. Jedes Haus zählt einzeln. Aktuell aktive Namen.|Eventi online in UTC. Ogni casa conta separatamente. Nomi attivi oggi.
Paliers du Défi|Challenge stages|Etapas do desafio|Etapas del reto|Serienstufen|Fasi della sfida
Chaque palier reste actif jusqu’au suivant. De 1 à 8 propriétaires et de 15 à 1 800 secondes.|Each stage lasts until the next. 1–8 owners and 15–1,800 seconds.|Cada etapa dura até a próxima. 1 a 8 vizinhos e 15 a 1800 segundos.|Cada etapa dura hasta la siguiente. De 1 a 8 vecinos y de 15 a 1800 segundos.|Jede Stufe gilt bis zur nächsten. 1 bis 8 Nachbarn und 15 bis 1800 Sekunden.|Ogni fase dura fino alla successiva. Da 1 a 8 vicini e da 15 a 1800 secondi.
Dès la maison|From house|Da casa|Desde la casa|Ab Haus|Dalla casa
Propriétaires|Owners|Vizinhos|Vecinos|Nachbarn|Vicini
Durée (s)|Time (s)|Tempo (s)|Tiempo (s)|Dauer (s)|Durata (s)
+ Ajouter un palier|+ Add stage|+ Adicionar etapa|+ Añadir etapa|+ Stufe hinzufügen|+ Aggiungi fase
Retirer le palier|Remove stage|Remover etapa|Quitar etapa|Stufe entfernen|Rimuovi fase
Vitesse de poursuite|Chase speed|Velocidade de perseguição|Velocidad de persecución|Verfolgungstempo|Velocità di inseguimento
100 % conserve la vitesse d’origine. Seul le propriétaire qui a repéré un raton accélère ou ralentit pendant la poursuite. Un bruit seul ne suffit pas.|100% keeps the original speed. Only an owner who spotted a raccoon changes speed during the chase. Noise alone is not enough.|100% mantém a velocidade original. Só o vizinho que viu um guaxinim muda de velocidade na perseguição. Só o barulho não basta.|100 % conserva la velocidad original. Solo cambia la velocidad del vecino que vio un mapache durante la persecución. El ruido por sí solo no basta.|100 % ist das Originaltempo. Nur der Nachbar, der einen Waschbären gesehen hat, ändert bei der Verfolgung sein Tempo. Ein Geräusch allein reicht nicht.|100% mantiene la velocità originale. Solo il vicino che ha visto un procione cambia velocità durante l’inseguimento. Il rumore da solo non basta.
Historique|History|Histórico|Historial|Verlauf|Cronologia
Valeurs d’origine|Default values|Valores padrão|Valores originales|Standardwerte|Valori iniziali
Publier les réglages|Publish settings|Publicar ajustes|Publicar ajustes|Einstellungen veröffentlichen|Pubblica impostazioni
Réglages actifs|Live settings|Ajustes ativos|Ajustes activos|Aktive Einstellungen|Impostazioni attive
Lecture seule|Read only|Somente leitura|Solo lectura|Schreibgeschützt|Sola lettura
Abandonner les changements ?|Discard changes?|Descartar alterações?|¿Descartar cambios?|Änderungen verwerfen?|Annullare le modifiche?
Accès ou serveur indisponible.|Access or server unavailable.|Acesso ou servidor indisponível.|Acceso o servidor no disponible.|Zugriff oder Server nicht verfügbar.|Accesso o server non disponibile.
Appliquer aux nouvelles parties ?|Apply to new games?|Aplicar aos novos jogos?|¿Aplicar a nuevas partidas?|Auf neue Spiele anwenden?|Applicare alle nuove partite?
Les maisons doivent être en ordre croissant.|Houses must be in ascending order.|Casas em ordem crescente.|Las casas deben ir en orden creciente.|Häuser müssen aufsteigend sortiert sein.|Le case devono essere in ordine crescente.
Limite atteinte.|Limit reached.|Limite atingido.|Límite alcanzado.|Grenze erreicht.|Limite raggiunto.
Version dépassée. Actualise la page.|Stale version. Refresh the page.|Versão antiga. Atualize.|Versión antigua. Actualiza.|Veraltete Version. Bitte aktualisieren.|Versione vecchia. Aggiorna.
`
  .trim()
  .split('\n')
  .map((s) => s.split('|'))
const messages = new Map<string,string>()
for (const cells of rows) {
  const key = cells[0].startsWith('@') ? cells.shift()!.slice(1) : cells[0]
  if (cells.length !== languages.length || cells.some(v=>!v)) throw Error('Translation: '+key)
  messages.set(key,cells[index])
}
export const t = (key:string) => messages.get(key) ?? game(key)
export const modeTitle = (mode:number) => t(['Facile','Normal','Difficile','Défi','Surprises'][mode])
export const tierTitle = () => t('Dès la maison')
