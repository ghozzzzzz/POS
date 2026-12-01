"use client";

import { useEffect } from "react";
import { api } from "@/services/api";

export default function Home() {
  useEffect(() => {
    api.get("/transactions")
      .then((res) => {
        console.log("DATA:", res.data);
      })
      .catch((err) => {
        console.error("ERROR:", err);
      });
  }, []);

  return (
    <div>
      <h1>POS Frontend Running 🔥</h1>
    </div>
  );
}