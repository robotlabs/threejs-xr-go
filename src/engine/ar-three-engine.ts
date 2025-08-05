import * as THREE from "three";
import { ARButton } from "three/examples/jsm/webxr/ARButton.js";
import type App from "@/app/app";
import { LightManager } from "./light-manager";

export default class ARThreeEngine {
  private app: App;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private lights: LightManager;

  // AR-specific properties
  private controller1: THREE.XRTargetRaySpace;
  private controller2: THREE.XRTargetRaySpace;
  private reticle: THREE.Mesh;
  private hitTestSource: XRHitTestSource | null = null;
  private hitTestSourceRequested: boolean = false;

  // Object creation
  private cylinderGeometry: THREE.CylinderGeometry;

  constructor(app: App) {
    this.app = app;
    this.initThree();
    this.initLights();
    this.initAR();
  }

  private initThree(): void {
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.01,
      20
    );

    // Create WebGL renderer with AR support
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setAnimationLoop(this.animate.bind(this));
    this.renderer.xr.enabled = true;
  }

  private initLights(): void {
    this.lights = new LightManager(this.scene);

    // Add hemisphere light for AR
    const light = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 3);
    light.position.set(0.5, 1, 0.25);
    this.scene.add(light);
  }

  private initAR(): void {
    // Create AR button and add to DOM
    const arButton = ARButton.createButton(this.renderer, {
      requiredFeatures: ["hit-test"],
    });
    document.body.appendChild(arButton);

    // Prepare geometry for objects to be placed
    this.cylinderGeometry = new THREE.CylinderGeometry(
      0.1,
      0.1,
      0.2,
      32
    ).translate(0, 0.1, 0);

    // Setup controllers
    this.setupControllers();

    // Setup reticle
    this.setupReticle();
  }

  private setupControllers(): void {
    const onSelect = () => {
      if (this.reticle.visible) {
        const material = new THREE.MeshPhongMaterial({
          color: 0xffffff * Math.random(),
        });
        const mesh = new THREE.Mesh(this.cylinderGeometry, material);

        // Position the mesh at the reticle location
        this.reticle.matrix.decompose(
          mesh.position,
          mesh.quaternion,
          mesh.scale
        );
        mesh.scale.y = Math.random() * 2 + 1;

        this.scene.add(mesh);
      }
    };

    this.controller1 = this.renderer.xr.getController(0);
    this.controller1.addEventListener("select", onSelect);
    this.scene.add(this.controller1);

    this.controller2 = this.renderer.xr.getController(1);
    this.controller2.addEventListener("select", onSelect);
    this.scene.add(this.controller2);
  }

  private setupReticle(): void {
    this.reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.15, 0.2, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial()
    );
    this.reticle.matrixAutoUpdate = false;
    this.reticle.visible = false;
    this.scene.add(this.reticle);
  }

  private animate(timestamp: number, frame?: XRFrame): void {
    if (frame) {
      this.handleHitTesting(frame);
    }

    this.update();
    this.render();
  }

  private handleHitTesting(frame: XRFrame): void {
    const referenceSpace = this.renderer.xr.getReferenceSpace();
    const session = this.renderer.xr.getSession();

    if (this.hitTestSourceRequested === false) {
      session?.requestReferenceSpace("viewer").then((referenceSpace) => {
        session
          ?.requestHitTestSource({ space: referenceSpace })
          .then((source) => {
            this.hitTestSource = source;
          });
      });

      session?.addEventListener("end", () => {
        this.hitTestSourceRequested = false;
        this.hitTestSource = null;
      });

      this.hitTestSourceRequested = true;
    }

    if (this.hitTestSource) {
      const hitTestResults = frame.getHitTestResults(this.hitTestSource);

      if (hitTestResults.length) {
        const hit = hitTestResults[0];
        this.reticle.visible = true;
        this.reticle.matrix.fromArray(
          hit.getPose(referenceSpace!)!.transform.matrix
        );
      } else {
        this.reticle.visible = false;
      }
    }
  }

  update(): void {
    // Add any update logic here
    // This is called every frame, similar to your existing ThreeEngine
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  resize(vw: number, vh: number): void {
    if (!this.renderer) return;

    this.camera.aspect = vw / vh;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(vw, vh, true);
  }

  // Method to add custom objects to the scene
  addObject(object: THREE.Object3D): void {
    this.scene.add(object);
  }

  // Method to get the scene for external manipulation
  getScene(): THREE.Scene {
    return this.scene;
  }

  // Method to get the camera
  getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }
}
