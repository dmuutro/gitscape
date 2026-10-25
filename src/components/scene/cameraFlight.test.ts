import { CameraControlsImpl } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { INTRO_DISTANCE } from "@/constants/scene";
import { flyToView, frameCityView, prepareIntroView } from "./cameraFlight";

CameraControlsImpl.install({ THREE });
afterEach(() => {
    gsap.globalTimeline.clear();
    vi.unstubAllGlobals();
});

beforeEach(() => {
    vi.stubGlobal(
        "DOMRect",
        class {
            x = 0;
            y = 0;
            width = 0;
            height = 0;
        },
    );
});

it("flies smoothly, can be interrupted, and returns to the saved view", () => {
    const controls = new CameraControlsImpl(new THREE.PerspectiveCamera());
    const home = {
        position: new THREE.Vector3(60, 50, 60),
        target: new THREE.Vector3(0, 10, 0),
    };
    const selected = {
        position: new THREE.Vector3(20, 25, 20),
        target: new THREE.Vector3(5, 8, -5),
    };
    const done = vi.fn();
    const outbound = flyToView(controls, home, selected, 1, done).pause();
    outbound.progress(0.3, false);
    const mid = {
        position: controls.getPosition(new THREE.Vector3(), false),
        target: controls.getTarget(new THREE.Vector3(), false),
    };
    expect(mid.position.distanceTo(home.position)).toBeGreaterThan(1);
    expect(mid.position.distanceTo(selected.position)).toBeGreaterThan(1);
    outbound.kill();
    expect(done).not.toHaveBeenCalled();

    const back = flyToView(controls, mid, home, 1, done).pause();
    back.progress(1, false);
    expect(
        controls
            .getPosition(new THREE.Vector3(), false)
            .distanceTo(home.position),
    ).toBeLessThan(0.00001);
    expect(
        controls.getTarget(new THREE.Vector3(), false).distanceTo(home.target),
    ).toBeLessThan(0.00001);
    expect(done).toHaveBeenCalledOnce();
    controls.dispose();
});

it("preserves a selected view on bounds changes and reframes the overview", () => {
    const controls = new CameraControlsImpl(new THREE.PerspectiveCamera());
    controls.setLookAt(60, 50, 60, 0, 10, 0, false);
    const position = controls.getPosition(new THREE.Vector3(), false);
    const target = controls.getTarget(new THREE.Vector3(), false);
    const bounds = new THREE.Sphere(new THREE.Vector3(30, 20, 30), 80);
    expect(frameCityView(controls, bounds, true)).toBeNull();
    expect(controls.getPosition(new THREE.Vector3(), false)).toEqual(position);
    expect(controls.getTarget(new THREE.Vector3(), false)).toEqual(target);
    expect(frameCityView(controls, bounds, false)).not.toBeNull();
    expect(controls.getTarget(new THREE.Vector3(), false)).toEqual(
        bounds.center,
    );
    controls.dispose();
});

it("prepares the intro pose before playback and can restore reduced-motion framing", () => {
    const controls = new CameraControlsImpl(new THREE.PerspectiveCamera());
    controls.setLookAt(60, 50, 60, 0, 10, 0, false);
    const framed = controls.getSpherical(new THREE.Spherical()).clone();
    prepareIntroView(controls, framed, false);
    const start = controls.getSpherical(new THREE.Spherical(), false);
    expect(start.radius).toBeCloseTo(framed.radius * INTRO_DISTANCE);
    expect(start.phi).toBeLessThan(framed.phi);
    prepareIntroView(controls, framed, true);
    expect(controls.getSpherical(new THREE.Spherical(), false)).toEqual(framed);
    controls.dispose();
});
