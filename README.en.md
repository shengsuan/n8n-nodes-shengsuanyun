---

# n8n-nodes-shengsuanyun

[![简体中文](https://img.shields.io/badge/Language-简体中文-red?longCache=true&style=for-the-badge)](./README.md)

This is a community node plugin for n8n designed to integrate the **ShengSuanYun** intelligent AI API routing service into your n8n workflows.

[n8n](https://n8n.io/) is a visual automation workflow platform.

---

## Installation Guide (Local Development & Deployment)

If you are installing this plugin in a local development environment or via source code, please follow these steps:

### 1. Compile the Plugin

Run the following commands in the root directory of the plugin to build the project:

```bash
npm install
npm run build

```

### 2. Link to Local n8n

To make your local n8n instance recognize this node, you can use `npm link`:

```bash
# Execute within the plugin directory
npm link

# Switch to your n8n installation directory (usually ~/.n8n/nodes or your development folder)
cd ~/.n8n/nodes
npm link n8n-nodes-shengsuanyun

```

### 3. Restart n8n

Once the installation or linking is complete, restart your n8n instance, and the plugin will load automatically.

---

## Supported Operations

This node currently supports the following ShengSuanYun API operations:

* **Browse Available Models**: View and manage computing resources and available AI models.
* **Invoke LLMs**: Access cutting-edge Large Language Models (LLMs) and industry-specific leading models.
* **Invoke Embedding Models**: Utilize high-performance embedding models that stay updated with the latest industry advancements.

---

## Credentials Configuration

Before using this node, you need to configure your ShengSuanYun API credentials:

1. Register and log in to the [ShengSuanYun Platform](https://www.shengsuanyun.com/).
2. Obtain your **[API Key](https://console.shengsuanyun.com/user/keys)** from the User Center or Developer Settings.
3. Create a new credential in n8n, select `ShengSuanYun API`, and enter your Key.

---

## Compatibility

* **Minimum n8n Version**: 0.190.0
* **Tested Version**: 1.x.x
* **Node.js Version**: Node.js 18.x or higher is recommended.

---

## Local Development & Debugging (Usage)

If you need to modify the code and preview changes in real-time:

1. Use `npm run dev` to start the watch mode (if the script is configured in `package.json`).
2. Ensure n8n is running in development mode, or restart n8n after every code change and `build`.

---

## Resources

* [n8n Community Nodes Documentation](https://docs.n8n.io/integrations/community-nodes/)
* [ShengSuanYun API Documentation](https://docs.router.shengsuanyun.com/)

## Version History

* **0.1.0**: Initial release, supporting basic task submission features.

---