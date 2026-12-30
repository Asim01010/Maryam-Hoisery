import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useCart } from "./Cart/useCart";

gsap.registerPlugin(useGSAP);
const motion = "(prefers-reduced-motion: no-preference)";

export function useCardMotion(index: number) {
  const card = useRef<HTMLElement>(null);
  useGSAP(() => {
    const root = card.current!;
    const media = gsap.matchMedia();
    media.add(motion, () => {
      const reveal = gsap.from(root, {
        paused: true, y: 20, opacity: 0, duration: 0.48,
        delay: (index % 4) * 0.045, ease: "power3.out", clearProps: "transform,opacity",
      });
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          reveal.play();
          observer.disconnect();
        }
      }, { rootMargin: "60px" });
      observer.observe(root);
      const show = () => reveal.progress(1);
      root.addEventListener("focusin", show);
      return () => {
        root.removeEventListener("focusin", show);
        observer.disconnect();
      };
    });
    media.add(motion + " and (hover: hover) and (pointer: fine)", () => {
      const frame = root.querySelector(".product-frame")!;
      const hover = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } })
        .to(frame, { y: -5, duration: 0.35 })
        .to(root.querySelector(".product-photo"), { scale: 1.065, duration: 0.7 }, 0);
      const enter = () => hover.timeScale(1).play();
      const leave = () => hover.reverse().timeScale(1.6);
      root.addEventListener("pointerenter", enter);
      root.addEventListener("pointerleave", leave);
      return () => {
        root.removeEventListener("pointerenter", enter);
        root.removeEventListener("pointerleave", leave);
      };
    });
    return () => media.revert();
  }, { scope: card });
  return card;
}

// One listener for dynamically mounted buttons, including the quick view dialog.
export function StoreMotion() {
  const { count } = useCart();
  const previous = useRef(count);
  useEffect(() => {
    if (count > previous.current && matchMedia(motion).matches) {
      const badge = document.querySelector(".mh-action[aria-label='Cart'] span.absolute");
      if (badge) gsap.fromTo(badge, { scale: 1.75 }, {
        scale: 1, duration: 0.55, ease: "elastic.out(1,0.48)", overwrite: true, clearProps: "transform",
      });
    }
    previous.current = count;
  }, [count]);

  useEffect(() => {
    const allowed = matchMedia(motion);
    function press(event: MouseEvent) {
      if (!allowed.matches || !(event.target instanceof Element)) return;
      const button = event.target.closest("button:is([data-press], .mh-action, .product-card button, .shop-preview button):enabled");
      if (!button) return;
      gsap.fromTo(button, { scale: 0.92 }, {
        scale: 1, duration: 0.38, ease: "back.out(2.4)", overwrite: true, clearProps: "transform",
      });
      const heart = button.querySelector(".lucide-heart");
      if (heart && button.getAttribute("aria-pressed") === "false") {
        gsap.fromTo(heart, { scale: 0.6, rotation: -16 }, {
          scale: 1, rotation: 0, duration: 0.56, ease: "elastic.out(1.3,0.45)", overwrite: true, clearProps: "transform",
        });
      }
    }
    document.addEventListener("click", press, true);
    return () => document.removeEventListener("click", press, true);
  }, []);
  return null;
}
