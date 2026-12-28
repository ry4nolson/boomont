// paint for everything that isn't a person. the same sums three.js does: bumps with no tangents, light from the sky and ground, a color for each car and tree
import bevy_pbr::render::{forward_io::{VertexOutput, FragmentOutput}, pbr_fragment::pbr_input_from_standard_material, pbr_functions::{alpha_discard, apply_pbr_lighting, main_pass_post_lighting_processing}, mesh_functions::get_tag, mesh_view_bindings::view};

struct Look { kind: f32, bump: f32, pad: vec2<f32>, sky: vec4<f32>, ground: vec4<f32> }
@group(constants::MATERIAL_BIND_GROUP) @binding(100) var<uniform> look: Look;
@group(constants::MATERIAL_BIND_GROUP) @binding(101) var pic: texture_2d<f32>;
@group(constants::MATERIAL_BIND_GROUP) @binding(102) var pic_sampler: sampler;

@fragment
fn fragment(in: VertexOutput, @builtin(front_facing) is_front: bool) -> FragmentOutput {
    var p = pbr_input_from_standard_material(in, is_front);
    if look.kind < 0.5 {
        if look.bump > 0.0 {
            let n = textureSample(pic, pic_sampler, in.uv).xyz * 2.0 - 1.0; let N = p.N; let q0 = dpdx(in.world_position.xyz); let q1 = -dpdy(in.world_position.xyz); let a = dpdx(in.uv); let b = -dpdy(in.uv);
            let x1 = cross(q1, N); let x0 = cross(N, q0); let T = x1 * a.x + x0 * b.x; let B = x1 * a.y + x0 * b.y; let d = max(dot(T, T), dot(B, B)); let s = select(inverseSqrt(d), 0.0, d == 0.0); p.N = normalize(T * s * n.x * look.bump + B * s * n.y * look.bump + N * n.z);
        }
    } else {
        let tag = get_tag(in.instance_index); let own = vec3(f32(tag & 1023u), f32((tag >> 10u) & 1023u), f32((tag >> 20u) & 1023u)) / 511.5; let k = in.color.a; var c = vec4(in.color.rgb * mix(vec3(1.0), own, k), 1.0);
        if look.kind > 1.5 { let t = textureSample(pic, pic_sampler, in.uv); c = vec4(c.rgb * mix(vec3(1.0), t.rgb * 4.0, k), mix(1.0, t.a, k)); if c.a < 0.4 { discard; } c.a = 1.0; }
        p.material.base_color = c;
    }
    p.material.base_color = alpha_discard(p.material.flags, p.material.alpha_cutoff, p.material.base_color);
    var out: FragmentOutput; out.color = apply_pbr_lighting(p);
    out.color += vec4(p.material.base_color.rgb * (1.0 - p.material.metallic) * mix(look.ground.rgb, look.sky.rgb, p.N.y * 0.5 + 0.5) * view.exposure, 0.0);
    out.color = main_pass_post_lighting_processing(p, out.color); return out;
}
