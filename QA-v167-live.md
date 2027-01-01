# V167 production repeated-generation investigation (Jan 1, 2027)

User reported repeated failures despite previous successful single-image demo. Tested in a newly created fictional chat in signed-in mobile-frame preview (not physical device):

| Build | Request | Observed result |
|---|---|---|
| V165 | Ordinary Hinglish landscape snow-mountain photograph | 1024×768 actual image |
| V165 | New 9:16 red sports-car photograph | Upstream HTTP 400; draft retained |
| V165 | Same scene 3:4 | Upstream HTTP 400; draft retained |
| V166 | Exact 3:4 prompt after diagnostic deployment | 768×1024 actual image |
| V166 | Original 9:16 scene | HTTP 400, Cloudflare code 3030; draft retained |
| V167 | New neutral 9:16 vase and flower photograph | 576×1024 actual image |
| V167 | New neutral 9:16 green bicycle photograph | 576×1024 actual image |
| V167 | Normal Hinglish prior-photo edit, bicycle green to blue | 576×1024 actual edited image, previous reference shown |

The last three V167 requests succeeded consecutively with the same existing Cloudflare provider/model. Actual rendered natural dimensions were inspected; the blue bicycle image was visually consistent with the request, similar wall and lighting (not pixel-identical). No auto retry occurred in these successful requests. The safe temporary-capacity retry and cancellation were separately tested with fixtures. Provider code 3030 was reproduced, but these results do not prove that every failed 3030 was caused by dimensions or that any prompt will always succeed. No automatic retry to bypass an ambiguous or flagged request, no new provider/account, no paid billing.

The new fictional demo chat was labelled "V167 Photo reliability — repeated actual generation" and left available in the mobile preview. Prior remembered Cloudflare image permission was restored off; existing images/chat contents were unchanged. No physical iPhone test or direct reproduction of the user's undisclosed exact failed prompt was performed.
