// Ava browser runtime: a minimal, honest BYOK (bring-your-own-key) runtime.
//
// It fetches agent-manifest.json + the published Ava network definition
// (ava.network.json), runs the front agent ("ava") in the visitor's browser
// on a model the visitor chooses, and offers the grounded page actions from
// site-actions.js to the model as website_* tools.
//
// The visitor supplies their own API key and pays their own provider; this
// site pays nothing and holds no key. The key is kept only in this tab's
// sessionStorage and is sent only in the Authorization header to the router
// base URL the visitor leaves in the page — never to this site, never in a
// URL, prompt, tool argument, or log. Actions marked irreversible never run
// until the visitor confirms in a visible dialog; declining returns a tool
// result saying so and the action is not executed.
//
// All demo data is fictional. The guided packet demo on the page works
// without any key.

var KEY_STORAGE = "ava-byok-key";
var MAX_TOOL_STEPS = 6;

export async function loadAvaNetwork(base) {
    base = base || "./";
    var manifestResponse = await fetch(base + "agent-manifest.json");
    if (!manifestResponse.ok) {
        throw new Error("agent-manifest.json could not be loaded (HTTP " + manifestResponse.status + ")");
    }
    var manifest = await manifestResponse.json();
    var net = (manifest.networks || []).find(function (n) {
        return n.name === "ava";
    });
    if (!net) throw new Error("ava network not in manifest");
    var networkPath = String(net.hocon || "").replace(/^\.\//, "");
    var networkResponse = await fetch(base + networkPath);
    if (!networkResponse.ok) {
        throw new Error(networkPath + " could not be loaded (HTTP " + networkResponse.status + ")");
    }
    var definition = await networkResponse.json();
    var names = new Set((definition.tools || []).map(function (t) {
        return t.name;
    }));
    if (!names.has(net.front_man)) throw new Error("front agent missing from network");
    var declaredActions = new Set(
        (manifest.actions && manifest.actions.agentTools) || []
    );
    (definition.tools || []).forEach(function (agent) {
        (agent.tools || []).forEach(function (ref) {
            var isSiteAction = ref.indexOf("website_") === 0 &&
                declaredActions.has(ref.slice("website_".length));
            if (!names.has(ref) && !isSiteAction) {
                throw new Error("agent " + agent.name + " lists unknown tool " + ref);
            }
        });
    });
    return {manifest: manifest, definition: definition, front: net.front_man};
}

function frontAgent(loaded) {
    return loaded.definition.tools.find(function (t) {
        return t.name === loaded.front;
    });
}

function toolDefinitions(loaded) {
    var declared = (loaded.manifest.actions && loaded.manifest.actions.agentTools) || null;
    return window.AvaActions.list()
        .filter(function (action) {
            return !declared || declared.indexOf(action.name) !== -1;
        })
        .map(function (action) {
            return {
                type: "function",
                function: {
                    name: "website_" + action.name,
                    description: action.description + " [effect: " + action.effect + "]",
                    parameters: action.inputSchema
                }
            };
        });
}

export async function initAvaChat() {
    var keyInput = document.getElementById("avaKey");
    var keySave = document.getElementById("avaKeySave");
    var keyStatus = document.getElementById("avaKeyStatus");
    var routerInput = document.getElementById("avaRouter");
    var modelInput = document.getElementById("avaModel");
    var input = document.getElementById("avaInput");
    var sendButton = document.getElementById("avaSend");
    var log = document.getElementById("avaChatLog");
    if (!keyInput || !input || !sendButton || !log) return;

    var history = [];
    var busy = false;
    var routerEdited = false;

    function addTurn(kind, text) {
        var turn = document.createElement("div");
        turn.className = "turn " + kind;
        turn.textContent = text;
        log.appendChild(turn);
        turn.scrollIntoView({block: "nearest"});
        return turn;
    }

    try {
        var savedKey = window.sessionStorage.getItem(KEY_STORAGE);
        if (savedKey) {
            keyInput.value = savedKey;
            if (keyStatus) keyStatus.textContent = "Key restored for this tab session.";
        }
    } catch (err) { /* session storage unavailable; visitor can paste a key */
    }

    if (routerInput) {
        routerInput.addEventListener("input", function () {
            routerEdited = true;
        });
    }

    var loadedPromise = loadAvaNetwork("./").then(function (loaded) {
        var router = loaded.manifest.llm_router || {};
        if (routerInput && !routerEdited && router.base_url) {
            routerInput.value = router.base_url;
        }
        return loaded;
    });

    if (keySave) {
        keySave.addEventListener("click", function () {
            var key = keyInput.value.trim();
            if (!key) {
                if (keyStatus) {
                    keyStatus.textContent = "Paste your own API key first — or use the guided packet demo above, no key needed.";
                }
                return;
            }
            try {
                window.sessionStorage.setItem(KEY_STORAGE, key);
                if (keyStatus) {
                    keyStatus.textContent = "Key saved for this tab session. It is sent only to the router above.";
                }
            } catch (err) {
                if (keyStatus) {
                    keyStatus.textContent = "This browser would not store the key; it will be used from the field above for this page only.";
                }
            }
        });
    }

    function confirmIrreversible(action) {
        var dialog = document.getElementById("confirmDialog");
        var title = document.getElementById("confirmTitle");
        var text = document.getElementById("confirmText");
        var cancelButton = document.getElementById("confirmCancel");
        var okButton = document.getElementById("confirmOk");
        var question = action.name === "share_verified_packet"
            ? "Share verified packet with agency?"
            : "Confirm irreversible action: " + action.name + "?";
        if (!dialog || typeof dialog.showModal !== "function") {
            return Promise.resolve(window.confirm(question + " " + action.description));
        }
        return new Promise(function (resolve) {
            var settled = false;

            function finish(answer) {
                if (settled) return;
                settled = true;
                cancelButton.removeEventListener("click", onCancel);
                okButton.removeEventListener("click", onOk);
                dialog.removeEventListener("cancel", onDismiss);
                dialog.removeEventListener("close", onDismiss);
                if (dialog.open) dialog.close();
                resolve(answer);
            }

            function onCancel() {
                finish(false);
            }

            function onOk() {
                finish(true);
            }

            function onDismiss(event) {
                if (event) event.preventDefault();
                finish(false);
            }

            title.textContent = question;
            text.textContent = "Ava wants to run the irreversible action \"" + action.name +
                "\" (website_" + action.name + "): " + action.description +
                " It will not run unless you confirm.";
            cancelButton.addEventListener("click", onCancel);
            okButton.addEventListener("click", onOk);
            dialog.addEventListener("cancel", onDismiss);
            dialog.addEventListener("close", onDismiss);
            dialog.showModal();
            cancelButton.focus();
        });
    }

    async function runToolCall(call) {
        var toolName = (call.function && call.function.name) || "";
        var actionName = toolName.indexOf("website_") === 0
            ? toolName.slice("website_".length)
            : toolName;
        var action = window.AvaActions ? window.AvaActions.get(actionName) : null;
        if (!action) {
            return "That tool is not available on this page: " + toolName + ".";
        }
        if (action.effect === "irreversible") {
            var confirmed = await confirmIrreversible(action);
            if (!confirmed) {
                addTurn("sys", "You declined \"" + action.name + "\" — it was not done.");
                return "The visitor declined to confirm the irreversible action \"" +
                    action.name + "\", so it was not done. Do not retry it unless the visitor asks again.";
            }
        }
        try {
            var result = window.AvaActions.run(actionName);
            addTurn("sys", "Ava used website_" + actionName + " (" + action.effect + ").");
            return String(result);
        } catch (err) {
            return "That action could not be completed on this page: " + err.message;
        }
    }

    async function send() {
        if (busy) return;
        var text = input.value.trim();
        if (!text) return;
        var key = keyInput.value.trim();
        if (!key) {
            try {
                key = window.sessionStorage.getItem(KEY_STORAGE) || "";
            } catch (err) {
                key = "";
            }
        }
        if (!key) {
            addTurn("sys", "Ava needs your own API key to chat: paste it in the key field above and save it, " +
                "or use the guided packet demo above — that works without any key. This site holds no key and pays nothing.");
            keyInput.focus();
            return;
        }
        var router = (routerInput ? routerInput.value.trim() : "").replace(/\/+$/, "");
        if (!/^https:\/\//.test(router) && !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(router)) {
            addTurn("sys", "The LLM router base URL must start with https:// (or http://localhost for a local router). " +
                "Your key was not sent anywhere.");
            return;
        }
        var model = (modelInput ? modelInput.value.trim() : "") || "alibaba/qwen3.8-flash";

        busy = true;
        sendButton.disabled = true;
        addTurn("visitor", text);
        input.value = "";
        history.push({role: "user", content: text});
        try {
            var loaded = await loadedPromise;
            var system = frontAgent(loaded).instructions +
                " You run in the visitor's browser. Your grounded tools are the website_* actions offered to you; " +
                "the page asks the visitor to confirm before any irreversible action runs.";
            var tools = toolDefinitions(loaded);
            var answered = false;
            for (var step = 0; step < MAX_TOOL_STEPS; step++) {
                var response = await fetch(router + "/chat/completions", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": "Bearer " + key
                    },
                    body: JSON.stringify({
                        model: model,
                        messages: [{role: "system", content: system}].concat(history),
                        tools: tools,
                        tool_choice: "auto"
                    })
                });
                if (!response.ok) {
                    var detail = "";
                    try {
                        detail = (await response.text()).slice(0, 300);
                    } catch (err) {
                        detail = "";
                    }
                    throw new Error("the router returned HTTP " + response.status +
                        (detail ? " — " + detail : "") +
                        ". Check your key, router URL, and model name.");
                }
                var data = await response.json();
                var message = data && data.choices && data.choices[0] && data.choices[0].message;
                if (!message) throw new Error("the router reply had no message in it.");
                var toolCalls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
                if (!toolCalls.length) {
                    var reply = typeof message.content === "string" && message.content.trim()
                        ? message.content
                        : "Ava had nothing to add — ask her about the packet, or ask her to complete the next step.";
                    history.push({role: "assistant", content: reply});
                    addTurn("ava-turn", reply);
                    answered = true;
                    break;
                }
                history.push({
                    role: "assistant",
                    content: typeof message.content === "string" ? message.content : null,
                    tool_calls: toolCalls
                });
                for (var c = 0; c < toolCalls.length; c++) {
                    var result = await runToolCall(toolCalls[c]);
                    history.push({
                        role: "tool",
                        tool_call_id: toolCalls[c].id,
                        content: result
                    });
                }
            }
            if (!answered) {
                addTurn("sys", "Ava reached the step limit for this message. Ask her again to keep going — " +
                    "the packet state above shows exactly where things stand.");
            }
        } catch (err) {
            addTurn("sys", "Ava could not reach the model: " + err.message +
                " Your key was sent only to the router you chose. The guided packet demo above still works without a key.");
        } finally {
            busy = false;
            sendButton.disabled = false;
            input.focus();
        }
    }

    sendButton.addEventListener("click", send);
    input.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            send();
        }
    });

    await loadedPromise;
}

if (typeof window !== "undefined") window.loadAvaNetwork = loadAvaNetwork;
