// Contact us: a card for each of the Collective's leads, lit by the follow-spot; "Send a message"
// opens a popup that writes to that lead (src/sections/contactCards.js, contactMessage.js, shared
// with Apply to be a sponsor).
import { bootPage } from '../site/boot.js';
import { setupContactCards } from '../sections/contactCards.js';

bootPage(({ reduced }) => setupContactCards({ reduced }));
