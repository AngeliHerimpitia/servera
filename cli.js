#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const os = require('os');

const demarrerServeur = require('./server');

const argumentsCLI = process.argv.slice(2);

// Afficher l'aide
if (argumentsCLI.includes('--help')) {
    console.log(`
SERVERA - Serveur de developpement pour fichiers statiques

Usage:
  servera go <directory> [options]
  servera stop [--port <number>]

Commands:
  go                  Start the development server
  stop                Stop the development server

Options:
  --port <number>     Specify the server port
  --host              Expose the server on the local network
  --help              Display help information
    `);

    process.exit(0);
}

// Recuperer la commande
const commande = argumentsCLI[0];

if (commande === undefined) {
    console.log('Erreur : commande manquante.');
    console.log('Utilisez --help pour afficher les commandes disponibles.');
    process.exit(1);
}

// ===================================
// COMMANDE STOP
// ===================================

if (commande === 'stop') {

    let port = 3000;

    if (argumentsCLI.length > 3) {
        console.log('Erreur : trop d arguments.');
        process.exit(1);
    }

    const indexPort = argumentsCLI.indexOf('--port');

    if (indexPort !== -1) {

        if (argumentsCLI[indexPort + 1] === undefined) {
            console.log('Erreur : valeur du port manquante.');
            process.exit(1);
        }

        if (!/^\d+$/.test(argumentsCLI[indexPort + 1])) {
            console.log('Erreur : numero de port invalide.');
            process.exit(1);
        }

        port = Number(argumentsCLI[indexPort + 1]);
    }

    if (
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535
    ) {
        console.log('Erreur : numero de port invalide.');
        process.exit(1);
    }

    const fichierPID = path.join(
        os.tmpdir(),
        `servera-${port}.pid`
    );

    if (!fs.existsSync(fichierPID)) {
        console.log(`Aucun serveur SERVERA trouve sur le port ${port}.`);
        process.exit(1);
    }

    const pid = Number(
        fs.readFileSync(fichierPID, 'utf8')
    );

    if (!Number.isInteger(pid) || pid <= 0) {
        console.log('Erreur : fichier PID invalide.');
        fs.unlinkSync(fichierPID);
        process.exit(1);
    }

    try {

        process.kill(pid, 'SIGTERM');

        console.log(`Arret de SERVERA demande sur le port ${port}.`);

    } catch (erreur) {

        console.log('Le processus SERVERA est introuvable.');

        fs.unlinkSync(fichierPID);

        process.exit(1);
    }

    process.exit(0);
}

// ===================================
// COMMANDE GO
// ===================================

if (commande === 'go') {

    const optionsAutorisees = ['--port', '--host'];
    const optionsVues = [];

    let dossier = '.';
    let nombreDossiers = 0;
    let port = 3000;
    let adresse = '127.0.0.1';

    // 1. Analyser les arguments
    for (let i = 1; i < argumentsCLI.length; i++) {

        const argument = argumentsCLI[i];

        // Verifier les options
        if (argument.startsWith('-')) {

            // Verifier les options inconnues
            if (!optionsAutorisees.includes(argument)) {
                console.log(`Erreur : option inconnue '${argument}'.`);
                console.log('Utilisez --help pour afficher les options disponibles.');
                process.exit(1);
            }

            // Verifier les options repetees
            if (optionsVues.includes(argument)) {
                console.log(`Erreur : l'option '${argument}' est utilisee plusieurs fois.`);
                process.exit(1);
            }

            optionsVues.push(argument);

            // Traiter --port
            if (argument === '--port') {

                const valeurPort = argumentsCLI[i + 1];

                if (
                    valeurPort === undefined ||
                    valeurPort.startsWith('-')
                ) {
                    console.log('Erreur : valeur du port manquante.');
                    process.exit(1);
                }

                port = Number(valeurPort);

                i++;
            }

            // Traiter --host
            else if (argument === '--host') {

                const valeurSuivante = argumentsCLI[i + 1];

                if (
                    valeurSuivante !== undefined &&
                    !valeurSuivante.startsWith('-') &&
                    /^\d+$/.test(valeurSuivante)
                ) {
                    console.log("Erreur : l'option '--host' ne prend aucune valeur.");
                    process.exit(1);
                }

                adresse = '0.0.0.0';
            }
        }

        // Traiter le dossier
        else {

            nombreDossiers++;

            if (nombreDossiers > 1) {
                console.log('Erreur : un seul dossier peut etre specifie.');
                process.exit(1);
            }

            dossier = argument;
        }
    }

    // 2. Verifier le port
    if (
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535
    ) {
        console.log('Erreur : numero de port invalide.');
        console.log('Le port doit etre un nombre entre 1 et 65535.');
        process.exit(1);
    }

    // 3. Verifier le dossier
    const cheminDossier = path.resolve(dossier);

    if (!fs.existsSync(cheminDossier)) {
        console.log("Erreur : le dossier demande n'existe pas.");
        process.exit(1);
    }

    if (!fs.statSync(cheminDossier).isDirectory()) {
        console.log("Erreur : le chemin indique n'est pas un dossier.");
        process.exit(1);
    }

    // 4. Demarrer le serveur
    console.log('Demarrage de SERVERA...');

    demarrerServeur(cheminDossier, port, adresse);

}

// ===================================
// COMMANDE INCONNUE
// ===================================

else {

    console.log(`Erreur : commande inconnue '${commande}'.

Utilisez 'servera --help' pour afficher les commandes disponibles.`);

    process.exit(1);
}