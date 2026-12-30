// The film's laptop, standing still: one real screen on it, a camera, and a clear ground so it can stand on any colour.
import * as THREE from 'three'
import {laptop, studio} from './models'

export type Pose = {eye: [number, number, number]; to: [number, number, number]; yaw?: number; lean?: number; lens?: number}

/** Draws the laptop with `picture` on its screen, and gives back a PNG with a clear ground. */
export async function still(picture: string, width: number, height: number, pose: Pose) {
	await document.fonts.load('500 40px Figtree', 'esc')
	const image = new Image()
	image.src = picture
	await image.decode()
	const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true})
	renderer.setSize(width, height, false)
	renderer.setClearColor(0, 0)
	renderer.toneMapping = THREE.NoToneMapping
	const map = new THREE.Texture(image)
	map.colorSpace = THREE.SRGBColorSpace
	map.anisotropy = 16
	map.needsUpdate = true
	const scene = new THREE.Scene()
	scene.environment = studio(renderer)
	scene.environmentIntensity = 1.5
	scene.environmentRotation.y = 0.4
	const {group, lid} = laptop(new THREE.MeshBasicMaterial({map, toneMapped: false}))
	group.rotation.y = pose.yaw ?? 0
	lid.rotation.x = pose.lean ?? -0.3
	scene.add(group)
	const lens = new THREE.PerspectiveCamera(pose.lens ?? 26, width / height, 0.3, 400)
	lens.position.set(...pose.eye)
	lens.lookAt(...pose.to)
	renderer.render(scene, lens)
	const url = renderer.domElement.toDataURL('image/png')
	renderer.dispose()
	return url
}
