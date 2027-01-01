"use client";

import React, { addTransitionType, createContext, startTransition, useContext, useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, deleteField, doc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { BOOKS_CHANGED } from "@/lib/motion";
import type { ARC, NewARCData } from "@/lib/books";
import { useAuth } from "./AuthContext";

interface DatabaseContextType {
  arcs: ARC[];
  loading: boolean;
  failed: boolean;
  addARC: (arc: NewARCData) => Promise<void>;
  /** A field set to undefined is removed. */
  updateARC: (id: string, arcData: Partial<ARC>) => Promise<void>;
  deleteARC: (id: string) => Promise<void>;
}

const DatabaseContext = createContext<DatabaseContextType>({
  arcs: [],
  loading: true,
  failed: false,
  addARC: async () => {},
  updateARC: async () => {},
  deleteARC: async () => {},
});

/**
 * Firestore saves on the device at once and sends it when there is a connection,
 * but its promise waits for the server. So nothing here waits: only a refusal is reported.
 */
function save(write: Promise<void>) {
  write.catch((error) => {
    console.error("Saving failed:", error);
    toast.error("Couldn't save that change", { description: "Try again in a moment." });
  });
}

export const DatabaseProvider = ({ children }: { children: React.ReactNode }) => {
  const uid = useAuth().user?.uid;
  // Tagged with the account, so a switch never shows the last one's books.
  const [data, setData] = useState<{ uid: string; arcs: ARC[]; failed: boolean } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let first = true;
    return onSnapshot(
      query(collection(db, "arcs"), where("ownerId", "==", uid)),
      (snapshot) => {
        const arcs = snapshot.docs.map((item) => {
          const fields = item.data({ serverTimestamps: "estimate" });
          return { ...fields, id: item.id, createdAt: fields.createdAt?.toDate?.() ?? null, updatedAt: fields.updatedAt?.toDate?.() ?? null } as ARC;
        });
        // The first books simply appear. After that, cards move to their new place.
        if (first) setData({ uid, failed: false, arcs });
        else startTransition(() => { addTransitionType(BOOKS_CHANGED); setData({ uid, failed: false, arcs }); });
        first = false;
      },
      (error) => {
        console.error("Loading books failed:", error);
        setData({ uid, arcs: [], failed: true });
      },
    );
  }, [uid]);

  const value = useMemo<DatabaseContextType>(() => {
    const current = data?.uid === uid ? data : null;
    return {
      arcs: current?.arcs ?? [],
      loading: !!uid && !current,
      failed: !!current?.failed,
      addARC: async (arc) => {
        if (!uid) return;
        const fields = Object.fromEntries(Object.entries(arc).filter(([, field]) => field !== undefined));
        save(setDoc(doc(collection(db, "arcs")), { ...fields, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
      },
      updateARC: async (id, patch) => {
        const fields = Object.fromEntries(Object.entries(patch).map(([key, field]) => [key, field === undefined ? deleteField() : field]));
        save(updateDoc(doc(db, "arcs", id), { ...fields, updatedAt: serverTimestamp() }));
      },
      deleteARC: async (id) => save(deleteDoc(doc(db, "arcs", id))),
    };
  }, [data, uid]);

  return <DatabaseContext.Provider value={value}>{children}</DatabaseContext.Provider>;
};

export const useDatabase = () => useContext(DatabaseContext);

