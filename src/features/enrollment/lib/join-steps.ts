/** The steps a parent sees at the top of every sign-up screen. */
export const JOIN_STEPS = ["מסלול", "פרטים", "חתימה", "תשלום"] as const;

/** A link staff sent: the plan is already picked. */
export const LINK_STEPS = ["פרטים", "חתימה", "תשלום"] as const;

/** The steps of the payment pages, by where the order came from; paying is always the last. */
export const paymentSteps = (fromLink: boolean): readonly string[] => (fromLink ? LINK_STEPS : JOIN_STEPS);

/** A link for a Plan already paid for, or given without charging. */
export const LINK_STEPS_PAID = ["פרטים", "חתימה"] as const;
