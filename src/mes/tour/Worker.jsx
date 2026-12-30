// El operario. Se dibuja con articulaciones: manos y pies van a un punto y el codo o la rodilla se calculan.
const mix = (a, b, x) => a + (b - a) * x;

function limb([ax, ay], [tx, ty], len, bend) {
  let dx = tx - ax, dy = ty - ay;
  const far = Math.hypot(dx, dy) || 1, d = Math.min(far, len * 1.98);
  dx = (dx / far) * d; dy = (dy / far) * d;
  const h = Math.sqrt(Math.max(0, len * len - (d * d) / 4)) * bend;
  return { d: `M${ax} ${ay}L${ax + dx / 2 - (dy / d) * h} ${ay + dy / 2 + (dx / d) * h}L${ax + dx} ${ay + dy}`, end: [ax + dx, ay + dy] };
}

export default function Worker({ x, y, dir = 1, stride = null, hands, tablet = true, press = 0, look = 0 }) {
  const walking = stride !== null;
  const s = walking ? Math.sin(stride) : 0, c = walking ? Math.cos(stride) : 0;
  const bob = walking ? Math.abs(s) * -1.5 : 0;
  const hip = [0, -41 - bob], neck = [walking ? 3 : 1, -66 - bob];
  const feet = walking ? [[s * 15, -Math.max(0, c) * 7], [-s * 15, -Math.max(0, -c) * 7]] : [[-6, 0], [6, 0]];
  const pad = [17, -56 - bob];
  const near = hands?.[0] ?? (tablet ? [mix(12, 17, press), mix(-50, -57, press) - bob] : [-s * 14 + 3, -39]);
  const far = hands?.[1] ?? (tablet ? [pad[0] - 1, pad[1] + 6] : [s * 14 + 3, -39]);
  const armFar = limb([neck[0] + 3, neck[1] + 3], far, 15, 1), armNear = limb([neck[0] - 3, neck[1] + 3], near, 15, 1);
  const legs = feet.map((f, i) => limb([hip[0] + (i ? 2 : -2), hip[1]], f, 21.5, -1));
  const torso = `M${hip[0]} ${hip[1] - 3}L${neck[0]} ${neck[1] + 5}`;
  const head = [neck[0] + 2, neck[1] - 13];
  const showTablet = tablet && !hands;

  const outline = [armFar.d, legs[0].d, legs[1].d, armNear.d];
  return (
    <g className="worker" transform={`translate(${x} ${y})`}>
      <ellipse className="shade" cx="2" cy="1" rx="19" ry="5" />
      <g transform={`scale(${dir} 1)`}>
        <g className="edge">
          {outline.map((d, i) => <path key={i} d={d} strokeWidth="11" />)}
          <path d={torso} strokeWidth="22" />
          <circle cx={head[0]} cy={head[1]} r="9" />
        </g>
        <path className="sleeve back" d={armFar.d} /><circle className="skin" cx={armFar.end[0]} cy={armFar.end[1]} r="3.3" />
        {[1, 0].map((i) => (
          <g key={i}>
            <path className={i ? 'leg back' : 'leg'} d={legs[i].d} />
            <path className="boot" d={`M${legs[i].end[0] - 2} ${legs[i].end[1] - 2}h8`} />
          </g>
        ))}
        <path className="vest" d={torso} />
        <path className="band" d={`M${mix(hip[0], neck[0], 0.4) - 8.5} ${mix(hip[1], neck[1], 0.42)}h17`} />
        <g transform={`rotate(${look} ${head[0]} ${head[1] + 6})`}>
          <circle className="skin" cx={head[0]} cy={head[1]} r="7" />
          <path className="cap" d={`M${head[0] - 7.4} ${head[1] - 1}a7.4 7.4 0 0 1 14.8 0h5.5v-2.2h-6z`} />
          <path className="glasses" d={`M${head[0] + 1.5} ${head[1] + 1.6}h5.6`} />
        </g>
        {showTablet && <rect className="tablet" x={pad[0] - 2} y={pad[1] - 7} width="5" height="17" rx="1.6" transform={`rotate(18 ${pad[0]} ${pad[1]})`} />}
        <path className="sleeve" d={armNear.d} /><circle className="skin" cx={armNear.end[0]} cy={armNear.end[1]} r="3.4" />
      </g>
    </g>
  );
}
