# Assistant knowledge and shared conversations

## Activation

The feature is off by default. Keep it off until the business owner approves the private schema, access rules and retention policy. The migration depends on the existing private studio schema. Only apply it to the dedicated business project after approval. It installs the initial public answers, two private tables, restricted server access and an hourly expiry job. Confirm the schedule and its first successful run. The public site and the local dashboard need the same server-side Supabase connection and STUDIO_ASSISTANT_ENABLED=true on each participating server. Restart the processes after configuration. Keep the dashboard bound to localhost. Never put database credentials in the browser.

Disabling the flag stops new sharing, edits and access to the erase endpoint. It does not clear stored chats or cancel expiry. Keep the erase route available for existing participants when planning a shutdown.

## Founders

* Open Knowledge to search and edit approved answers. Gift package fields also supply the card and order amount. Check the wording in all three languages before saving. Changes are picked up when the assistant opens or the window regains focus. The bundled guide remains the offline fallback. Other page copy is managed separately.
* Add FAQ lets you enter up to ten alternative questions. Matching ignores case and most punctuation. Use distinct phrases. Review the text before ticking Publish. All published questions and answers are public. Do not copy identifying details into them.
* If the other founder has just edited an answer, refresh and reconcile the edits. The activity log records the editor and key, without the submitted copy or chat content.
* Conversations lists shared exchanges. Needs review highlights redirects and questions requiring human review. Submitted messages and reply text come from a visitor’s browser and may be inaccurate. They are not verified orders or training data. Contact masking is best effort. Never copy private details into tickets or answers.

## Visitors

Sharing starts off and is separate from Remember Me. Only new pairs of visitor messages and assistant replies sent with sharing on are submitted for review. Clearing the history or deleting the shared copy turns off sharing and requests removal. Until a request succeeds, the tab keeps its random erase token for a retry. Closing the tab can lose that token. Earlier chats are not imported. The server stores the token digest, a random conversation ID, consent version, timestamps, language, service and a review flag. It limits each conversation to 60 exchanges and hides it 90 days after it starts. Clearing removes its contents and leaves an empty marker against delayed writes. The hourly job deletes expired rows including those markers. Database backups follow the host’s own lifecycle.

## Checks

Run npm test and npm --prefix frontend run build from the project root. Before enabling production, verify both private founder sign-ins, refusal of public reads, fresh answers, opt-in, erasure, expiry and price consistency using synthetic data. No real enquiry or message to a customer is needed.
