
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const chokidar = require('chokidar');
const WebSocket = require('ws');

let dossierPublic = path.join(__dirname, 'public');

const typesMIME = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
    '.txt': 'text/plain',
    '.pdf': 'application/pdf',
    '.mp4': 'video/mp4',
    '.mp3': 'audio/mpeg',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2'
};

// Serveur HTTP
const serveur = http.createServer((req, res) => {

    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, {
            'Content-Type': 'text/plain; charset=utf-8',
            'Allow': 'GET, HEAD'
        });
        return res.end('405 - Method Not Allowed');
    }

    let cheminURL;

    try {
        cheminURL = decodeURIComponent(
            new URL(req.url, 'http://localhost').pathname
        );
    } catch (erreur) {
        res.writeHead(400, {
            'Content-Type': 'text/plain; charset=utf-8'
        });
        return res.end('400 - Bad Request');
    }

    const cheminFichier = path.resolve(
        dossierPublic,
        '.' + cheminURL
    );

    const cheminRelatif = path.relative(
        dossierPublic,
        cheminFichier
    );

    if (
        cheminRelatif.startsWith('..') ||
        path.isAbsolute(cheminRelatif)
    ) {
        res.writeHead(403, {
            'Content-Type': 'text/plain; charset=utf-8'
        });
        return res.end('403 - Forbidden');
    }

    fs.stat(cheminFichier, (erreur, statistiques) => {

        if (erreur) {
            res.writeHead(404, {
                'Content-Type': 'text/plain; charset=utf-8'
            });
            return res.end('404 - Not Found');
        }

        let fichierFinal = cheminFichier;

        if (statistiques.isDirectory()) {
            fichierFinal = path.join(cheminFichier, 'index.html');
        } else if (!statistiques.isFile()) {
            res.writeHead(404, {
                'Content-Type': 'text/plain; charset=utf-8'
            });
            return res.end('404 - Not Found');
        }

        fs.stat(fichierFinal, (erreurFichier, statsFichier) => {

            if (erreurFichier || !statsFichier.isFile()) {
                res.writeHead(404, {
                    'Content-Type': 'text/plain; charset=utf-8'
                });
                return res.end('404 - Not Found');
            }

            const extension = path.extname(fichierFinal).toLowerCase();
            const type = typesMIME[extension] || 'application/octet-stream';

            res.writeHead(200, {
                'Content-Type': type
            });

            if (req.method === 'HEAD') {
                return res.end();
            }

            if (extension === '.html') {

                fs.readFile(fichierFinal, 'utf8', (erreurLecture, contenu) => {

                    if (erreurLecture) {
                        return res.end('500 - Internal Server Error');
                    }

                    const scriptLiveReload = `
<script>
    const connexion = new WebSocket('ws://' + location.host);

    connexion.addEventListener('message', function(event) {
        if (event.data === 'reload') {
            location.reload();
        }
    });
</script>
`;

                    if (/<\/body>/i.test(contenu)) {
                        contenu = contenu.replace(
                            /<\/body>/i,
                            scriptLiveReload + '</body>'
                        );
                    } else {
                        contenu += scriptLiveReload;
                    }

                    res.end(contenu);
                });

            } else {

                const flux = fs.createReadStream(fichierFinal);

                flux.on('error', () => {
                    if (!res.headersSent) {
                        res.writeHead(500, {
                            'Content-Type': 'text/plain; charset=utf-8'
                        });
                    }

                    res.end('500 - Internal Server Error');
                });

                flux.pipe(res);
            }
        });
    });
});

// Serveur WebSocket
const wss = new WebSocket.Server({
    server: serveur
});

// Adresses IPv4 du PC
function obtenirAdressesIP() {

    const interfaces = os.networkInterfaces();
    const adresses = [];

    for (const nomInterface in interfaces) {

        for (const adresse of interfaces[nomInterface]) {

            if (
                adresse.family === 'IPv4' &&
                !adresse.internal
            ) {
                adresses.push(adresse.address);
            }
        }
    }

    return adresses;
}

// Démarrage du serveur
function demarrerServeur(
    dossier,
    port = 3000,
    adresse = '127.0.0.1'
) {

    dossierPublic = path.resolve(dossier);

    if (!fs.existsSync(dossierPublic) ||
        !fs.statSync(dossierPublic).isDirectory()) {

        console.error('Erreur : dossier invalide.');
        return;
    }

    const fichierPID = path.join(
        os.tmpdir(),
        `servera-${port}.pid`
    );

    console.log('\nDossier servi :', dossierPublic);
    console.log('Dossier surveillé :', dossierPublic);

    // Surveillance du dossier du projet
    const observateur = chokidar.watch(dossierPublic, {

        ignoreInitial: true,

        ignored: [
            /(^|[\/\\])node_modules([\/\\]|$)/,
            /(^|[\/\\])\.git([\/\\]|$)/,
            /(^|[\/\\])\.cache([\/\\]|$)/,
            /(^|[\/\\])\.vscode([\/\\]|$)/,
            /(^|[\/\\])AppData([\/\\]|$)/
        ],

        persistent: true
    });

    observateur.on('all', (evenement, chemin) => {

        console.log(
            `[${evenement}] ${path.relative(dossierPublic, chemin)}`
        );

        wss.clients.forEach(client => {

            if (client.readyState === WebSocket.OPEN) {
                client.send('reload');
            }

        });
    });

    observateur.on('error', erreur => {
        console.error('Erreur Chokidar :', erreur.message);
    });

    serveur.once('error', erreur => {

        console.error('Erreur du serveur HTTP :', erreur.message);

        observateur.close();
    });

    wss.once('error', erreur => {
        console.error('Erreur WebSocket :', erreur.message);
    });

    let arretEnCours = false;

    function arreter() {

        if (arretEnCours) {
            return;
        }

        arretEnCours = true;

        console.log('\nArrêt de SERVERA...');

        observateur.close();

        wss.clients.forEach(client => {
            client.terminate();
        });

        wss.close();

        serveur.close(() => {

            if (fs.existsSync(fichierPID)) {
                fs.unlinkSync(fichierPID);
            }

            console.log('SERVERA est arrêté.');

            process.exit(0);
        });
    }

    process.once('SIGINT', arreter);
    process.once('SIGTERM', arreter);

    serveur.listen(port, adresse, () => {

        fs.writeFileSync(fichierPID, String(process.pid));

        console.log('\nSERVERA est démarré !');

        console.log(`Local : http://localhost:${port}`);

        if (adresse === '0.0.0.0') {

            const adresses = obtenirAdressesIP();

            adresses.forEach(ip => {
                console.log(`LAN : http://${ip}:${port}`);
            });
        }

        console.log(`Dossier : ${dossierPublic}`);
        console.log('\nEn attente des modifications...');
        console.log('Pour arrêter : servera stop');
    });
}

module.exports = demarrerServeur;
