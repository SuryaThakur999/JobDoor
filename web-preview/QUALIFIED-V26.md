# JobDoor: tested matching release

This folder is the static JobDoor build verified on [the existing JobDoor site](https://career-check-demo.surge.sh/), Surge revision `1797962201459`. It keeps the desktop app and editable browser source in this repository unchanged. This is a release snapshot, not the original editable source or a source-parity claim.

`qualified-v26/` contains the exact files served at the site root. It contains all 55 previously verified paths and one additional versioned script; the preserved paths include byte-identical assets kept from the prior release, including license notices and earlier asset URLs. The page now displays readable employer quotes and retains original source evidence and links. Verify the snapshot from this directory:

```sh
cd qualified-v26
sha256sum -c ../qualified-v26.sha256
```

JobDoor reads a CV locally. An explicit market selection takes priority. If it cannot identify a single current location, it asks for a market. Recommendations use duties and experience in the CV; missing or conflicting required evidence goes to Review rather than being used to draft application kits. JobDoor does not submit applications.

The live Boston smoke test used a fictional CV and public job-board requests. Tests using a prepared set of openings check matching, not what the live search will discover. Job availability can change, and some employers have no supported automatic feed.
