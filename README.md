
# SERVERA

### A lightweight Node.js development server with Live Reload and LAN sharing.

Developed in Madagascar 🇲🇬, designed for developers worldwide.

SERVERA is a lightweight development server built with Node.js to simplify the development and testing of static websites.

It provides a local HTTP server, automatic browser reloading when source files change, and LAN access so other devices on the same network can preview your project in real time.

## Features

- **HTTP Server:** Serve static websites locally.
- **Live Reload:** Automatically refresh the browser when files are added, modified, or deleted.
- **LAN Sharing:** Access your development project from other devices on the same local network.
- **Custom Port:** Choose the port used by the server.
- **Lightweight:** Built with Node.js and a few dependencies.

## Requirements

- Node.js
- npm

## Installation

Install SERVERA globally using npm:

```bash
npm install -g servera-mg
```

Once installed, the `servera` command will be available in your terminal.

## NPM Package

SERVERA is available on npm:

[https://www.npmjs.com/package/servera-mg](https://www.npmjs.com/package/servera-mg)

## Quick Start

Navigate to your project directory:

```bash
cd my-project
```

Start SERVERA:

```bash
servera go .
```

Your development server will be available at:

```text
http://localhost:3000
```

## Usage

Start the server in the current directory:

```bash
servera go .
```

Start the server in a specific directory:

```bash
servera go ./public
```

Use a custom port:

```bash
servera go . --port 4000
```

Enable LAN access:

```bash
servera go . --host
```

Combine LAN access with a custom port:

```bash
servera go . --port 4000 --host
```

Display available commands:

```bash
servera --help
```

Stop the server:

```bash
servera stop
```

Stop a server using a specific port:

```bash
servera stop --port 4000
```

## How It Works

SERVERA uses:

- **Node.js HTTP module** to serve static files.
- **Chokidar** to monitor file changes.
- **WebSocket** to communicate with connected browsers.
- **Node.js OS module** to discover local network IP addresses.

When a watched file changes, SERVERA sends a message through WebSocket to connected browsers, triggering an automatic page reload.

## Project Structure

```text
servera/
├── cli.js
├── server.js
├── package.json
├── package-lock.json
├── README.md
├── LICENSE
└── .gitignore
```

## Contributing

Contributions, suggestions, and bug reports are welcome.

Feel free to open an issue or submit a pull request.

## Author

**Angeli Herimpitia**

- GitHub: [@AngeliHerimpitia](https://github.com/AngeliHerimpitia)

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

Developed in Madagascar 🇲🇬, designed for developers worldwide.
