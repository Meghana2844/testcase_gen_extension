import * as vscode from 'vscode';
import axios from 'axios';

export function activate(context: vscode.ExtensionContext) {

    const disposable = vscode.commands.registerCommand('edgelab.generateTests', async () => {

        const editor = vscode.window.activeTextEditor;

        if (!editor) {
            vscode.window.showErrorMessage("Open a file first.");
            return;
        }

        // Extract selected code
        const selection = editor.selection;
        const selectedCode = selection.isEmpty
    		? editor.document.getText()
    		: editor.document.getText(selection);

        if (!selectedCode) {
            vscode.window.showWarningMessage("Please select code to generate tests.");
            return;
        }

        const language = editor.document.languageId;

        vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: "EdgeLab: Generating Test Cases...",
                cancellable: false
            },
            async () => {
                try {

                    const response = await axios.post(
                        "https://edgelab-mbvn.onrender.com/api/v1/generate-testcases/",
                        {
                            code: selectedCode,
                            language: language
                        },
                        {
                            headers: {
                                "Content-Type": "application/json"
                            }
                        }
                    );

                    const testCases = response.data.test_cases;

                    showResults(testCases);

                } catch (error: any) {

                    console.error(error);

                    vscode.window.showErrorMessage(
                        error?.response?.data?.detail ||
                        "Failed to generate test cases."
                    );
                }
            }
        );
    });

    context.subscriptions.push(disposable);
}

function showResults(testCases: any[]) {

    const panel = vscode.window.createWebviewPanel(
        "edgeLabResults",
        "EdgeLab Test Cases",
        vscode.ViewColumn.Beside,
        { enableScripts: true }
    );

    let html = `
        <html>
        <body style="font-family: Arial; padding: 20px;">
            <h2>Generated Edge Test Cases</h2>
    `;

    if (!testCases || testCases.length === 0) {
        html += `<p>No test cases generated.</p>`;
    } else {

        testCases.forEach((tc, index) => {

            html += `
                <div style="
                    border:1px solid #ccc;
                    border-radius:6px;
                    padding:10px;
                    margin-bottom:12px;
                ">
                    <h3>${index + 1}. ${tc.title}</h3>

                    <p><strong>Description:</strong> ${tc.description}</p>

                    <p><strong>Input:</strong></p>
					<pre>${JSON.stringify(tc.input, null, 2)}</pre>

					<p><strong>Expected Output:</strong></p>
					<pre>${JSON.stringify(tc.expected_output, null, 2)}</pre>

                    <p>
                        <strong>Severity:</strong>
                        <span style="color:red">${tc.severity}</span>
                    </p>
                </div>
            `;
        });
    }

    html += `
        </body>
        </html>
    `;

    panel.webview.html = html;
}

export function deactivate() {}