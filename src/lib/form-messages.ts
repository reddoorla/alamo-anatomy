// The site gives no email address, so the package's own "Please email us directly" would leave
// a visitor with nowhere to go. Both messages name the phone instead.
const PHONE = "(210) 488-4001";

export const formMessages = {
  /** The site is not set up to send. */
  unavailableMessage: `This form is temporarily unavailable. Please call us at ${PHONE}.`,
  /** The message was refused or did not get through. */
  errorMessage: `Something went wrong sending your message. Please try again, or call us at ${PHONE}.`,
};
