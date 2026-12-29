//! the same few blocks in bevy. the page hands over the shapes and pictures, calls frame() when the screen's ready for one, and that's it.
//! done the way bevy wants it: one entity a thing, bevy does the culling and batching. the logic is the same sim crate the three.js version uses.
use bevy::{
    asset::{RenderAssetUsages, embedded_asset}, camera::{Exposure, Hdr, primitives::Aabb}, core_pipeline::tonemapping::Tonemapping, image::{ImageAddressMode, ImageFilterMode, ImageSampler, ImageSamplerDescriptor},
    light::{CascadeShadowConfig, cascade::{Cascade, Cascades}, DirectionalLightShadowMap, NotShadowCaster, ShadowFilteringMethod, SimulationLightSystems}, mesh::{Indices, MeshCompressionArgs, MeshAttributeCompressionFlags, MeshTag, MeshVertexAttribute, MeshVertexBufferLayoutRef, PrimitiveTopology, VertexFormat},
    pbr::{ExtendedMaterial, MaterialExtension, MaterialExtensionKey, MaterialExtensionPipeline, MaterialPlugin}, platform::time::Instant, prelude::*, render::{Extract, ExtractSchedule, Render, RenderApp, RenderSystems, render_asset::RenderAssets, render_resource::*, renderer::RenderQueue, texture::GpuImage}, shader::ShaderRef,
    window::{PresentMode, PrimaryWindow, RawHandleWrapper, RawHandleWrapperHolder, WindowPlugin, WindowResized, WindowResolution, WindowWrapper},
};
use sim::{ROW, Sim};
use std::cell::RefCell;
use wasm_bindgen::prelude::*;

const BONE: MeshVertexAttribute = MeshVertexAttribute::new("Bone", 409_409, VertexFormat::Uint8x4);
const ROWS: u32 = 1200;

#[derive(ShaderType, Clone, Copy, Debug, Default)]
struct Paint { kind: f32, bump: f32, pad: Vec2, sky: Vec4, ground: Vec4 }
#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
struct Look { #[uniform(100)] paint: Paint, #[texture(101)] #[sampler(102)] pic: Option<Handle<Image>> }
impl MaterialExtension for Look { fn fragment_shader() -> ShaderRef { "embedded://boomont_bevy/look.wesl".into() } }
#[derive(Asset, AsBindGroup, TypePath, Clone, Debug)]
struct Folk { #[uniform(100, visibility(vertex, fragment))] paint: Paint, #[texture(103, sample_type = "float", filterable = false, visibility(vertex))] bones: Handle<Image> }
impl MaterialExtension for Folk {
    fn vertex_shader() -> ShaderRef { "embedded://boomont_bevy/folk.wesl".into() }
    fn fragment_shader() -> ShaderRef { "embedded://boomont_bevy/folk.wesl".into() }
    fn prepass_vertex_shader() -> ShaderRef { "embedded://boomont_bevy/folk.wesl".into() }
    fn specialize(_: &MaterialExtensionPipeline, d: &mut RenderPipelineDescriptor, l: &MeshVertexBufferLayoutRef, _: MaterialExtensionKey<Self>) -> Result<(), SpecializedMeshPipelineError> {
        d.vertex.buffers = vec![l.0.get_layout(&[Mesh::ATTRIBUTE_POSITION.at_shader_location(0), Mesh::ATTRIBUTE_NORMAL.at_shader_location(1), Mesh::ATTRIBUTE_UV_0.at_shader_location(2), Mesh::ATTRIBUTE_COLOR.at_shader_location(5), BONE.at_shader_location(8)])?]; Ok(())
    }
}
type LookMat = ExtendedMaterial<StandardMaterial, Look>;
type FolkMat = ExtendedMaterial<StandardMaterial, Folk>;

/// everything the page gave us, and who's who
#[derive(Resource, Default)]
struct Stuff {
    images: Vec<Handle<Image>>, looks: Vec<Handle<LookMat>>, folks: Vec<Handle<FolkMat>>, meshes: Vec<(Handle<Mesh>, Aabb)>, piles: Vec<(Vec<usize>, usize)>, bones: Handle<Image>,
    sim: Option<Sim>, flat: Vec<f64>, props: Vec<Thing>, cars: Vec<Entity>, people: Vec<Entity>, twins: Vec<Entity>, cam: Option<Entity>, light: [Vec3; 4], sky: Vec4, ground: Vec4, height: f32,
}
struct Thing { e: Entity, pile: usize, at: Vec3, big: f32, close: f32, lod: usize }
#[derive(Component)] struct Lod(u8);
#[derive(Resource, Default, Clone)] struct Bones { data: Vec<f32>, to: Handle<Image> }

thread_local! { static APP: RefCell<Option<App>> = const { RefCell::new(None) }; }
fn app<R>(f: impl FnOnce(&mut App) -> R) -> R { APP.with(|a| f(a.borrow_mut().as_mut().unwrap())) }
fn stuff<R>(f: impl FnOnce(&mut World, &mut Stuff) -> R) -> R { app(|a| a.world_mut().resource_scope(|w, mut s: Mut<Stuff>| f(w, &mut s))) }

/// bevy usually finds its canvas through winit. the page already runs the clock, so just point at it
struct Page;
impl raw_window_handle::HasWindowHandle for Page { fn window_handle(&self) -> Result<raw_window_handle::WindowHandle<'_>, raw_window_handle::HandleError> { Ok(unsafe { raw_window_handle::WindowHandle::borrow_raw(raw_window_handle::RawWindowHandle::Web(raw_window_handle::WebWindowHandle::new(1))) }) } }
impl raw_window_handle::HasDisplayHandle for Page { fn display_handle(&self) -> Result<raw_window_handle::DisplayHandle<'_>, raw_window_handle::HandleError> { Ok(raw_window_handle::DisplayHandle::web()) } }

/// four half size steps... all the way down, so far things don't sparkle. three.js has the chip do this
fn shrink(w: usize, h: usize, first: &[u8]) -> (Vec<u8>, u32) {
    let mut out = first.to_vec(); let (mut w, mut h, mut at, mut n) = (w, h, 0, 1);
    while w > 1 || h > 1 {
        let (nw, nh) = ((w / 2).max(1), (h / 2).max(1)); let next = out.len(); out.resize(next + nw * nh * 4, 0); let (a, b) = out.split_at_mut(next); let a = &a[at..];
        for y in 0..nh { for x in 0..nw { let (x0, y0) = ((x * 2).min(w - 1), (y * 2).min(h - 1)); let (x1, y1) = ((x0 + 1).min(w - 1), (y0 + 1).min(h - 1)); for c in 0..4 { let p = |x: usize, y: usize| a[(y * w + x) * 4 + c] as u32; b[(y * nw + x) * 4 + c] = ((p(x0, y0) + p(x1, y0) + p(x0, y1) + p(x1, y1) + 2) / 4) as u8 } } }
        at = next; w = nw; h = nh; n += 1;
    }
    (out, n)
}

#[wasm_bindgen] pub fn start(w: u32, h: u32, light: &[f32]) {
    let v = |i: usize| Vec3::new(light[i], light[i + 1], light[i + 2]); // dir, sun, sky, ground, fog, then near, far, exposure, shadow, half
    let (dir, sun, sky, ground, fog, near, far, exposure, size) = (v(0), v(3), v(6), v(9), v(12), light[15], light[16], light[17] / 0.6, light[18]);
    let page = WindowWrapper::new(Page); let raw = RawHandleWrapper::new(&page).unwrap(); let mut a = App::new();
    a.world_mut().spawn((Window { resolution: WindowResolution::new(w, h), present_mode: PresentMode::AutoVsync, ..default() }, PrimaryWindow, RawHandleWrapperHolder(std::sync::Arc::new(std::sync::Mutex::new(Some(raw.clone())))), raw));
    a.add_plugins(DefaultPlugins.set(WindowPlugin { primary_window: None, exit_condition: bevy::window::ExitCondition::DontExit, close_when_requested: false, ..default() }));
    embedded_asset!(a, "look.wesl"); embedded_asset!(a, "folk.wesl");
    a.add_plugins((MaterialPlugin::<LookMat>::default(), MaterialPlugin::<FolkMat>::default())).insert_resource(DirectionalLightShadowMap { size: size as usize }).insert_resource(GlobalAmbientLight { brightness: 0.0, ..default() });
    // three's sun is an orthographic box 95 m wide, just ahead of you. bevy's would be fitted to the view, so put the same box in its place
    a.add_systems(PostUpdate, sun_box.after(SimulationLightSystems::UpdateDirectionalLightCascades).before(SimulationLightSystems::UpdateLightFrusta));
    a.sub_app_mut(RenderApp).init_resource::<Bones>().add_systems(ExtractSchedule, |mut b: ResMut<Bones>, s: Extract<Res<Stuff>>| { if let Some(sim) = &s.sim { b.data.clear(); b.data.extend_from_slice(&sim.bones); b.to = s.bones.clone() } })
        .add_systems(Render, (|b: Res<Bones>, images: Res<RenderAssets<GpuImage>>, q: Res<RenderQueue>| { let Some(i) = images.get(&b.to) else { return }; let rows = (b.data.len() / ROW / 4) as u32; q.write_texture(i.texture.as_image_copy(), unsafe { std::slice::from_raw_parts(b.data.as_ptr() as *const u8, b.data.len() * 4) }, TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(ROW as u32 * 16), rows_per_image: None }, Extent3d { width: ROW as u32, height: rows, depth_or_array_layers: 1 }) }).in_set(RenderSystems::PrepareResources));
    let lit = |c: Vec3| c.extend(0.0) / std::f32::consts::PI; let flat = |c: Vec3| Color::linear_rgb(c.x * exposure, c.y * exposure, c.z * exposure); let mut s = Stuff { sky: lit(sky), ground: lit(ground), height: h as f32, ..default() };
    let n = dir.normalize(); let x = Vec3::Y.cross(n).normalize(); s.light = [n, x, n.cross(x), Vec3::ZERO]; let k = sun.max_element();
    let w = a.world_mut(); w.spawn((DirectionalLight { color: Color::linear_rgb(sun.x / k, sun.y / k, sun.z / k), illuminance: k, shadow_maps_enabled: true, ..default() }, Transform::from_translation(n).looking_at(Vec3::ZERO, Vec3::Y), CascadeShadowConfig { bounds: vec![220.0], overlap_proportion: 0.0, minimum_distance: 0.1 }));
    s.cam = Some(w.spawn((Camera3d::default(), Camera { clear_color: ClearColorConfig::Custom(flat(fog)), ..default() }, Hdr, Msaa::Sample4, Tonemapping::AcesFitted, Exposure { ev100: -(exposure * 1.2).log2() }, ShadowFilteringMethod::Gaussian, Projection::Perspective(PerspectiveProjection { fov: 58f32.to_radians(), near: 0.3, far: 4000.0, ..default() }), DistanceFog { color: flat(fog), falloff: FogFalloff::Linear { start: near, end: far }, ..default() })).id());
    let mut img = Image::new_fill(Extent3d { width: ROW as u32, height: ROWS, depth_or_array_layers: 1 }, TextureDimension::D2, &[0; 16], TextureFormat::Rgba32Float, RenderAssetUsages::RENDER_WORLD); img.texture_descriptor.usage = TextureUsages::TEXTURE_BINDING | TextureUsages::COPY_DST; s.bones = w.resource_mut::<Assets<Image>>().add(img);
    w.insert_resource(s); APP.with(|c| *c.borrow_mut() = Some(a));
}
/// the graphics chip answers when it feels like it, so the page keeps asking
#[wasm_bindgen] pub fn ready() -> bool { app(|a| if a.plugins_state() == bevy::app::PluginsState::Ready { a.finish(); a.cleanup(); true } else { false }) }

fn sun_box(s: Res<Stuff>, mut l: Query<&mut Cascades>, cams: Query<Entity, With<Camera3d>>, map: Res<DirectionalLightShadowMap>) {
    let [z, x, y, at] = s.light; let (half, deep, back) = (47.5, 400.0, 200.0); let world = Mat4::from_cols(x.extend(0.0), y.extend(0.0), z.extend(0.0), (at + z * back).extend(1.0));
    let clip = Mat4::from_cols(Vec4::X / half, Vec4::Y / half, Vec4::new(0.0, 0.0, 1.0 / deep, 0.0), Vec4::new(0.0, 0.0, 1.0, 1.0));
    for mut c in &mut l { c.cascades.clear(); for e in &cams { c.cascades.insert(e, vec![Cascade { world_from_cascade: world, clip_from_cascade: clip, clip_from_world: clip * world.inverse(), texel_size: half * 2.0 / map.size as f32 }]); } }
}

#[wasm_bindgen] pub fn picture(w: u32, h: u32, srgb: bool, wrap: bool, sharp: u16, px: &[u8]) {
    let (data, n) = shrink(w as usize, h as usize, px); let mut i = Image::new_uninit(Extent3d { width: w, height: h, depth_or_array_layers: 1 }, TextureDimension::D2, if srgb { TextureFormat::Rgba8UnormSrgb } else { TextureFormat::Rgba8Unorm }, RenderAssetUsages::RENDER_WORLD); i.data = Some(data); i.texture_descriptor.mip_level_count = n;
    let m = if wrap { ImageAddressMode::Repeat } else { ImageAddressMode::ClampToEdge }; i.sampler = ImageSampler::Descriptor(ImageSamplerDescriptor { address_mode_u: m, address_mode_v: m, mag_filter: ImageFilterMode::Linear, min_filter: ImageFilterMode::Linear, mipmap_filter: ImageFilterMode::Linear, anisotropy_clamp: sharp, ..default() });
    stuff(|w, s| { let h = w.resource_mut::<Assets<Image>>().add(i); s.images.push(h) })
}
/// kind: 0 a wall or a street, 1 a prop or a car, 2 a tree. for people (3) the picture's their skin and clothes
#[wasm_bindgen] #[allow(clippy::too_many_arguments)] pub fn paint(kind: u32, map: i32, bump: i32, bumpy: f32, rough: f32, metal: f32, two: bool, cut: f32, clear: bool, lift: f32) {
    stuff(|w, s| {
        let pic = |i: i32| (i >= 0).then(|| s.images[i as usize].clone()); let paint = Paint { kind: kind as f32, bump: if kind == 0 && bump >= 0 { bumpy } else { 0.0 }, pad: Vec2::ZERO, sky: s.sky, ground: s.ground };
        let base = StandardMaterial { base_color_texture: pic(map), perceptual_roughness: rough, metallic: metal, double_sided: two, cull_mode: if two { None } else { Some(Face::Back) }, alpha_mode: if cut > 0.0 { AlphaMode::Mask(cut) } else if clear { AlphaMode::Blend } else { AlphaMode::Opaque }, depth_bias: lift, ..default() };
        if kind == 3 { let h = w.resource_mut::<Assets<FolkMat>>().add(ExtendedMaterial { base, extension: Folk { paint, bones: s.bones.clone() } }); s.folks.push(h) } else { let h = w.resource_mut::<Assets<LookMat>>().add(ExtendedMaterial { base, extension: Look { paint, pic: pic(bump) } }); s.looks.push(h) }
    })
}
/// col is a color for each corner, or how much each bone pulls for people. gives back its number
#[wasm_bindgen] pub fn shape(pos: Vec<f32>, nor: Vec<f32>, uv: Vec<f32>, col: Vec<u8>, bone: Vec<u8>, index: Vec<u32>) -> usize {
    fn three(v: Vec<f32>) -> Vec<[f32; 3]> { v.chunks_exact(3).map(|c| [c[0], c[1], c[2]]).collect() }
    let folk = !bone.is_empty(); let pos = three(pos); let (mut lo, mut hi) = (Vec3::MAX, Vec3::MIN); for &p in &pos { lo = lo.min(p.into()); hi = hi.max(p.into()) }
    let mut m = Mesh::new(PrimitiveTopology::TriangleList, RenderAssetUsages::RENDER_WORLD); m.insert_attribute(Mesh::ATTRIBUTE_POSITION, pos); m.insert_attribute(Mesh::ATTRIBUTE_NORMAL, three(nor)); m.insert_attribute(Mesh::ATTRIBUTE_UV_0, uv.chunks_exact(2).map(|c| [c[0], c[1]]).collect::<Vec<_>>());
    m.insert_attribute(Mesh::ATTRIBUTE_COLOR, col.chunks_exact(4).map(|c| [c[0], c[1], c[2], c[3]].map(|v| v as f32 / 255.0)).collect::<Vec<_>>()); if folk { m.insert_attribute(BONE, bevy::mesh::VertexAttributeValues::Uint8x4(bone.chunks_exact(4).map(|c| [c[0], c[1], c[2], c[3]]).collect())) }
    m.insert_indices(Indices::U32(index)); let args = MeshCompressionArgs { compress_attributes: if folk { MeshAttributeCompressionFlags::empty() } else { MeshAttributeCompressionFlags::COMPRESS_NORMAL }, ..MeshCompressionArgs::regular() };
    let m = m.compressed_mesh(&args).unwrap_or_else(|(m, _)| m); let b = if folk { Aabb::from_min_max(Vec3::new(-1.2, -0.3, -1.2), Vec3::new(1.2, 2.2, 1.2)) } else { Aabb::from_min_max(lo, hi) }; stuff(|w, s| { let h = w.resource_mut::<Assets<Mesh>>().add(m); s.meshes.push((h, b)); s.meshes.len() - 1 })
}
/// a building, a lot, a piece of street. the second one's the copy for the "every building twice" step
#[wasm_bindgen] pub fn put(mesh: usize, look: usize, x: f32, y: f32, z: f32, casts: bool, twin: bool) {
    stuff(|w, s| { let (m, b) = s.meshes[mesh].clone(); let mut e = w.spawn((Mesh3d(m), MeshMaterial3d(s.looks[look].clone()), Transform::from_xyz(x, y, z), b, if twin { Visibility::Hidden } else { Visibility::Visible })); if !casts { e.insert(NotShadowCaster); } if twin { let id = e.id(); s.twins.push(id) } })
}
/// which shapes a pile uses, full to simple
#[wasm_bindgen] pub fn pile(meshes: Vec<usize>, look: usize) { stuff(|_, s| s.piles.push((meshes, look))) }

fn own(c: &[f32]) -> MeshTag { let k = |v: f32| (v * 511.5).round().clamp(0.0, 1023.0) as u32; MeshTag::new(k(c[0]) | k(c[1]) << 10 | k(c[2]) << 20) }
#[wasm_bindgen] pub fn crowd(flat: Vec<f64>, cars: usize, people: usize) {
    stuff(|w, s| {
        if !flat.is_empty() { s.flat = flat } for e in s.cars.drain(..).chain(s.people.drain(..)) { w.despawn(e); } let first = s.props.is_empty(); let sim = Sim::new(&s.flat, cars, people);
        if first { for (k, q) in sim.piles[..sim.first_car].iter().enumerate() { let (list, look) = s.piles[k].clone(); let (mesh, b) = s.meshes[list[0]].clone(); for i in 0..q.n {
            let m = Mat4::from_cols_slice(&q.m[i * 16..i * 16 + 16]); let mut e = w.spawn((Mesh3d(mesh.clone()), MeshMaterial3d(s.looks[look].clone()), Transform::from_matrix(m), own(&q.c[i * 3..]), b, Visibility::Visible)); if !q.casts() { e.insert(NotShadowCaster); }
            s.props.push(Thing { e: e.id(), pile: k, at: m.w_axis.truncate(), big: m.x_axis.length().max(m.y_axis.length()).max(m.z_axis.length()), close: q.close(), lod: 0 }) } } }
        for a in &sim.cars { let (list, look) = s.piles[sim.first_car + a.kind as usize].clone(); let (m, b) = s.meshes[list[0]].clone(); s.cars.push(w.spawn((Mesh3d(m), MeshMaterial3d(s.looks[look].clone()), Transform::default(), own(&a.color), b, Lod(0))).id()) }
        for (i, p) in sim.people.iter().enumerate() { let (list, look) = s.piles[sim.first_folk + p.kind as usize].clone(); let (m, b) = s.meshes[list[0]].clone(); s.people.push(w.spawn((Mesh3d(m), MeshMaterial3d(s.folks[look].clone()), Transform::default(), MeshTag::new(i as u32), b, Lod(0))).id()) }
        s.sim = Some(sim);
    })
}
#[wasm_bindgen] pub fn twice(on: bool) { stuff(|w, s| for &e in &s.twins { if let Some(mut v) = w.get_mut::<Visibility>(e) { *v = if on { Visibility::Visible } else { Visibility::Hidden } } }) }
#[wasm_bindgen] pub fn resize(wide: u32, high: u32) { stuff(|w, s| { s.height = high as f32; let mut q = w.query::<(Entity, &mut Window)>(); let Ok((window, mut x)) = q.single_mut(w) else { return }; x.resolution.set_physical_resolution(wide, high); w.write_message(WindowResized { window, width: wide as f32, height: high as f32 }); }) }

/// how simple can it be. same sums as sift
fn plain(at: Vec3, big: f32, reach: f32, lods: usize, eye: Vec3, px: f32) -> usize { if lods < 2 { return 0 } let miss = big * px / ((at - eye).length() - reach * big).max(0.5); if lods > 2 && 0.06 * miss < 0.5 { 2 } else if 0.02 * miss < 0.5 { 1 } else { 0 } }
/// one frame. gives back how long the thinking took
#[wasm_bindgen] pub fn frame(dt: f64, x: f32, y: f32, z: f32, yaw: f32, pitch: f32) -> f32 {
    let t = Instant::now(); let think = stuff(|w, s| {
        let eye = Vec3::new(x, y, z); let rot = Quat::from_euler(EulerRot::YXZ, yaw, pitch, 0.0); if let Some(mut c) = s.cam.and_then(|c| w.get_mut::<Transform>(c)) { *c = Transform::from_translation(eye).with_rotation(rot) }
        let mut sim = s.sim.take().unwrap(); sim.step(dt / 2.0); sim.step(dt / 2.0); sim.pose(dt); let px = s.height / (2.0 * 29f32.to_radians().tan());
        { let [n, sx, sy, _] = s.light; let ahead = eye * Vec3::new(1.0, 0.0, 1.0) + Vec3::new(-yaw.sin(), 0.0, -yaw.cos()) * 26.0; let t = 95.0 / 2048.0; s.light[3] = sx * ((ahead.dot(sx) / t).round() * t) + sy * ((ahead.dot(sy) / t).round() * t) + n * ahead.dot(n); }
        let mut q = w.query::<(&mut Transform, &mut Mesh3d, &mut Lod)>();
        for (a, &e) in sim.cars.iter().zip(&s.cars) { let Ok((mut t, mut m, mut l)) = q.get_mut(w, e) else { continue }; let k = sim.first_car + a.kind as usize; let at = Vec3::new(a.x as f32, a.z as f32 + 0.118, a.y as f32); *t = Transform { translation: at, rotation: Quat::from_euler(EulerRot::YXZ, -a.a as f32, (a.pitch + a.nose) as f32, a.roll as f32), scale: Vec3::ONE }; let list = &s.piles[k].0; let v = plain(at, 1.0, sim.piles[k].reach(), list.len(), eye, px); if l.0 != v as u8 { l.0 = v as u8; m.0 = s.meshes[list[v]].0.clone() } }
        for (p, &e) in sim.people.iter().zip(&s.people) { let Ok((mut t, mut m, mut l)) = q.get_mut(w, e) else { continue }; let at = Vec3::new(p.x as f32, p.z as f32, p.y as f32); *t = Transform { translation: at, rotation: Quat::from_rotation_y(-(p.a + std::f64::consts::PI) as f32), scale: Vec3::splat(1.08 * p.tall as f32) }; let v = (at.distance(eye) > 9.0) as u8; if l.0 != v { l.0 = v; m.0 = s.meshes[s.piles[sim.first_folk + p.kind as usize].0[v as usize]].0.clone() } }
        for t in &mut s.props { let v = if t.close != 0.0 { let far = t.at.distance(eye); if t.close > 0.0 && far > 38.0 || t.close < 0.0 && far <= 38.0 { 9 } else { 0 } } else { plain(t.at, t.big, sim.piles[t.pile].reach(), s.piles[t.pile].0.len(), eye, px) }; if v != t.lod { if v == 9 || t.lod == 9 { if let Some(mut x) = w.get_mut::<Visibility>(t.e) { *x = if v == 9 { Visibility::Hidden } else { Visibility::Visible } } } if v != 9 && let Some(mut m) = w.get_mut::<Mesh3d>(t.e) { m.0 = s.meshes[s.piles[t.pile].0[v]].0.clone() } t.lod = v } }
        s.sim = Some(sim); t.elapsed().as_secs_f32() * 1000.0
    });
    app(|a| a.update()); think
}
