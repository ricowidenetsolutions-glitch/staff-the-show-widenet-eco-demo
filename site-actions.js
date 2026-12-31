// Ava site actions: the grounded page-local capabilities the Ava agent network
// can call as website_* tools. Declared in agent-manifest.json under
// actions.agentTools with effects read / write / irreversible.
//
// Each action operates on the shared fictional demo state that index.html
// exposes as window.AvaDemo { getState(), completeNext(), share() }.
// All data is fictional: Maya Demo, a fictional agency, fictional numbers.
// No real worker, agency, document, or personal data is touched, and no
// network request is made by these actions.
(function () {
    "use strict";

    function demo() {
        if (!window.AvaDemo) {
            throw new Error("The packet demo is not ready on this page yet.");
        }
        return window.AvaDemo;
    }

    function stateText(state) {
        var done = state.steps.filter(function (s) {
            return s.done;
        })
            .map(function (s) {
                return s.label;
            });
        var pending = state.steps.filter(function (s) {
            return !s.done;
        })
            .map(function (s) {
                return s.label;
            });
        return [
            "Fictional worker packet for " + state.worker + " (" + state.role + ", fictional demo data).",
            "Complete: " + state.percentComplete + "% (" + done.length + " of " +
            state.steps.length + " steps).",
            "Done: " + (done.length ? done.join("; ") : "nothing yet") + ".",
            "Still missing: " + (pending.length ? pending.join("; ") : "nothing — packet is verified and agency-ready") + ".",
            "Shared with agency: " + (state.shared ? "yes" : "not yet") + "."
        ].join(" ");
    }

    var actions = [
        {
            name: "get_packet_state",
            description: "Read the current state of the fictional worker packet: which steps are done, which are still missing, percent complete, and whether it has been shared with the fictional agency. Read-only; changes nothing.",
            effect: "read",
            inputSchema: {type: "object", properties: {}, additionalProperties: false},
            run: function () {
                return stateText(demo().getState());
            }
        },
        {
            name: "complete_next_packet_step",
            description: "Complete exactly one next step of the fictional worker packet (for example ID verified, tax form, food handler certification, availability, work history, coaching, final verification), the same as tapping Ava's next-step button. Returns the updated packet state.",
            effect: "write",
            inputSchema: {type: "object", properties: {}, additionalProperties: false},
            run: function () {
                var result = demo().completeNext();
                if (!result.completedStep) {
                    return "The fictional packet is already complete — every step is done and it is verified and agency-ready. " +
                        stateText(result.state);
                }
                return "Completed step: " + result.completedStep + ". " + stateText(result.state);
            }
        },
        {
            name: "share_verified_packet",
            description: "Share the completed, verified fictional packet with the fictional agency so it lands agency-ready. Irreversible: the visitor must confirm on the page before this runs. Only succeeds once every packet step is complete.",
            effect: "irreversible",
            inputSchema: {type: "object", properties: {}, additionalProperties: false},
            run: function () {
                var state = demo().getState();
                if (state.shared) {
                    return "The verified fictional packet was already shared with the agency; it is complete and agency-ready.";
                }
                if (!state.complete) {
                    var missing = state.steps.filter(function (s) {
                        return !s.done;
                    })
                        .map(function (s) {
                            return s.label;
                        });
                    return "The packet cannot be shared yet because it is not complete. Still missing: " +
                        missing.join("; ") + ". Complete the remaining steps first, then share.";
                }
                var shared = demo().share();
                return "Shared: the fictional agency now sees Maya Demo's complete, verified packet " +
                    "(ID, tax form, food handler certification, availability, work history, coaching done) " +
                    "with no missing items to chase. " + stateText(shared);
            }
        }
    ];

    var byName = {};
    actions.forEach(function (action) {
        byName[action.name] = action;
    });

    window.AvaActions = {
        list: function () {
            return actions.map(function (action) {
                return {
                    name: action.name,
                    description: action.description,
                    effect: action.effect,
                    inputSchema: action.inputSchema
                };
            });
        },
        get: function (name) {
            return byName[name] || null;
        },
        run: function (name) {
            var action = byName[name];
            if (!action) {
                return "That action is not available on this page: " + name + ".";
            }
            return action.run();
        }
    };
})();
