"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast";

/** Copies (or natively shares) this market's public URL. */
export function ShareButton({ title }: { title: string }) {
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setUrl(window.location.href);
    setCanShare(typeof navigator.share === "function");
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.push({ tone: "error", title: "Couldn’t copy the link", description: url });
    }
  }

  async function share() {
    try { await navigator.share({ title, url }); }
    catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) await copy(); }
  }

  const tweet = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${title} Where do you stand? On Clarity:`)}&url=${encodeURIComponent(url)}`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" size="sm" onClick={canShare ? share : copy} disabled={!url} aria-live="polite">
        {copied ? <Check className="size-4 text-yes" aria-hidden /> : canShare ? <Share2 className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        {copied ? "Link copied" : canShare ? "Share" : "Copy link"}
      </Button>
      <Button asChild variant="ghost" size="sm">
        <a href={tweet} target="_blank" rel="noopener noreferrer">Post on X</a>
      </Button>
    </div>
  );
}
