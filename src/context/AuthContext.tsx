"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import {
  createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, GoogleAuthProvider, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithCredential, signInWithPopup, signOut, updateProfile, type User,
} from "firebase/auth";
import { clearIndexedDbPersistence, collection, getDocsFromServer, query, terminate, waitForPendingWrites, where, writeBatch } from "firebase/firestore";
import { auth, db, googleProvider, hasFirebaseConfig, usesEmulator } from "@/lib/firebase";
import { isNative } from "@/lib/native";
import { forgetReminders, turnOffReminders } from "@/lib/push";
import { siteConfig } from "@/lib/siteConfig";

interface AuthContextType {
  user: User | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

export const canUseEmail = siteConfig.emailSignIn || usesEmulator;
export const usesPassword = (user: User) => user.providerData.some((provider) => provider.providerId === "password");

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<AuthContextType>({ user: null, loading: hasFirebaseConfig });
  useEffect(() => hasFirebaseConfig ? onAuthStateChanged(auth, (user) => setState({ user, loading: false })) : undefined, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);

/** Android shows its own account list. Google does not allow its sign-in page inside an app. */
async function askGoogle() {
  const { credential } = await FirebaseAuthentication.signInWithGoogle();
  if (!credential?.idToken) throw new Error("Google sent no ID token.");
  return GoogleAuthProvider.credential(credential.idToken);
}
export const signInWithGoogle = async () => isNative ? signInWithCredential(auth, await askGoogle()) : signInWithPopup(auth, googleProvider);
export const signInWithEmail = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);
export async function signUpWithEmail(name: string, email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
}

/** Changes made offline live only on this device, and signing out clears them. */
export async function hasUnsentChanges(): Promise<boolean> {
  return Promise.race([
    waitForPendingWrites(db).then(() => false, () => true),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 3000)),
  ]);
}

/** Leaves no books behind for the next person on this device. */
async function forgetDevice() {
  if (isNative) await FirebaseAuthentication.signOut().catch((error) => console.warn("Google not signed out:", error));
  await terminate(db).catch(() => {});
  await clearIndexedDbPersistence(db).catch((error) => console.warn("Saved books not cleared, another tab is open:", error?.code));
  // A full reload on purpose: the closed database cannot be used again on this page.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}

export async function logOut() {
  if (auth.currentUser) await turnOffReminders(auth.currentUser).catch((error) => console.warn("Reminders not turned off:", error));
  await signOut(auth);
  await forgetDevice();
}

/** Firebase only deletes an account right after its owner has signed in again. */
export async function deleteAccount(password?: string) {
  const user = auth.currentUser;
  if (!user) return;
  if (usesPassword(user)) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password ?? ""));
  else if (isNative) await reauthenticateWithCredential(user, await askGoogle());
  else await reauthenticateWithPopup(user, googleProvider);

  const { docs } = await getDocsFromServer(query(collection(db, "arcs"), where("ownerId", "==", user.uid)));
  for (let start = 0; start < docs.length; start += 500) {
    const batch = writeBatch(db);
    docs.slice(start, start + 500).forEach((item) => batch.delete(item.ref));
    await batch.commit();
  }
  await turnOffReminders(user).catch(() => {});
  await forgetReminders(user).catch((error) => console.warn("Reminders not removed:", error));
  await deleteUser(user);
  await forgetDevice();
}

/** An empty answer means the person closed the window themselves. */
export function explainAuthError(error: unknown): string {
  // Android's account list gives words instead of codes.
  const words = String((error as Error)?.message ?? "");
  if (isNative && /cancel/i.test(words)) return "";
  if (isNative && /no credential/i.test(words)) return "Add a Google account to this phone first, or use your email.";
  switch ((error as { code?: string })?.code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request": return "";
    case "auth/popup-blocked": return "Your browser blocked the Google window. Allow pop-ups, then try again.";
    case "auth/user-mismatch": return "That is a different Google account. Choose the one you are signed in with.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found": return "That email and password do not match. Try again, or use Google.";
    case "auth/email-already-in-use": return "This email already has an account. Sign in, or use Google if you joined that way.";
    case "auth/invalid-email": return "Check the email address.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements": return "Choose a stronger password, with at least 8 characters.";
    case "auth/too-many-requests": return "Too many tries. Wait a few minutes, then try again.";
    case "auth/network-request-failed": return "No connection. Check your internet and try again.";
    case "auth/operation-not-allowed": return "Email sign-in is not switched on yet. Use Google for now.";
    default: return "That didn't work. Try again.";
  }
}
