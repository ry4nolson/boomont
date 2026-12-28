// people. every bone's three rows are in a picture, one line a person, and the tag says which line
import bevy_pbr::render::{mesh_functions, view_transformations::position_world_to_clip};
@if(PREPASS_PIPELINE)
import bevy_pbr::prepass::io::VertexOutput;
@else
import bevy_pbr::render::{forward_io::{VertexOutput, FragmentOutput}, pbr_fragment::pbr_input_from_standard_material, pbr_functions::{apply_pbr_lighting, main_pass_post_lighting_processing}, mesh_view_bindings::view};

struct Look { kind: f32, bump: f32, pad: vec2<f32>, sky: vec4<f32>, ground: vec4<f32> }
@group(constants::MATERIAL_BIND_GROUP) @binding(100) var<uniform> look: Look;
@group(constants::MATERIAL_BIND_GROUP) @binding(103) var bones: texture_2d<f32>;

struct Vertex { @builtin(instance_index) instance_index: u32, @location(0) position: vec3<f32>, @location(1) normal: vec3<f32>, @location(2) uv: vec2<f32>, @location(5) weight: vec4<f32>, @location(8) bone: vec4<u32> }

@vertex
fn vertex(v: Vertex) -> VertexOutput {
    var out: VertexOutput; let y = mesh_functions::get_tag(v.instance_index); let w = vec4(v.weight.xyz, max(0.0, 1.0 - v.weight.x - v.weight.y - v.weight.z)); var r = array<vec4<f32>, 3>();
    for (var i = 0u; i < 4u; i++) { let x = v.bone[i] * 3u; let k = w[i]; for (var e = 0u; e < 3u; e++) { r[e] += textureLoad(bones, vec2(x + e, y), 0) * k; } }
    let p = vec4(v.position, 1.0); let at = vec4(dot(r[0], p), dot(r[1], p), dot(r[2], p), 1.0); let m = mesh_functions::get_world_from_local(v.instance_index);
    out.world_position = m * at; out.position = position_world_to_clip(out.world_position.xyz);
@if(PREPASS_PIPELINE && UNCLIPPED_DEPTH_ORTHO_EMULATION) { out.unclipped_depth = out.position.z; out.position.z = min(out.position.z, 1.0); }
@if(!PREPASS_PIPELINE) { let n = v.normal; out.world_normal = normalize((m * vec4(dot(r[0].xyz, n), dot(r[1].xyz, n), dot(r[2].xyz, n), 0.0)).xyz); let g = u32(v.weight.w * 255.0 + 0.5); out.color = vec4(1.0); if g > 0u && g < 4u { out.color = vec4(2.0 * textureLoad(bones, vec2(71u + g, y), 0).rgb, 1.0); } }
@if(VERTEX_UVS_A)
    out.uv = v.uv;
@if(VERTEX_OUTPUT_INSTANCE_INDEX)
    out.instance_index = v.instance_index;
    return out;
}

@if(!PREPASS_PIPELINE)
@fragment
fn fragment(in: VertexOutput, @builtin(front_facing) is_front: bool) -> FragmentOutput {
    var p = pbr_input_from_standard_material(in, is_front); p.material.base_color.a = 1.0; var out: FragmentOutput; out.color = apply_pbr_lighting(p);
    out.color += vec4(p.material.base_color.rgb * mix(look.ground.rgb, look.sky.rgb, p.N.y * 0.5 + 0.5) * view.exposure, 0.0);
    out.color = main_pass_post_lighting_processing(p, out.color); return out;
}
