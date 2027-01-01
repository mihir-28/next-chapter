export const siteConfig = {
    name: "Next Chapter",
    title: "Next Chapter: ARC tracker for book reviewers",
    description:
        "Know which advance copy to read next, and when its review is due. A simple ARC tracker for book reviewers, on your phone and computer.",
    url: "https://nextchapter-app.mihirnagda.in",
    locale: "en_US",
    keywords: [
        "Next Chapter",
        "ARC Tracker",
        "Advance Reader Copy tracker",
        "book review tracker",
        "reading progress tracker",
        "book organizer",
        "book blogger tools",
        "ARC tracking web app",
        "NetGalley tracker",
        "Edelweiss tracker",
        "review deadline manager",
        "reading planner",
        "book reviewer app",
        "reading dashboard",
        "PWA book tracker"
    ],
    version: "2.1.1",
    // Turn on after enabling Email/Password in Firebase > Authentication > Sign-in method.
    emailSignIn: false,
    repository: "https://github.com/mihir-28/next-chapter",
    // See docs/feedback.md
    feedbackRelay: "https://next-chapter-feedback.mihirnagda28-cc5.workers.dev/report",
    email: "mihirnagda28@gmail.com",
    location: "Mumbai, India",
    socialLinks: {
        github: "https://github.com/mihir-28",
        linkedin: "https://www.linkedin.com/in/mihir-an28/",
        x: "https://x.com/kyayaar_mihir",
        instagram: "https://instagram.com/kyayaar.mihir",
        website: "https://mihirnagda.in",
    },
    images: {
        og: "/og.png",
    },
} as const;

export const socialProfiles = Object.values(siteConfig.socialLinks).filter(Boolean) as string[];
