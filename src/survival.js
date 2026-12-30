export const BLOCKS = {
  grass:{label:"Grass",solid:true,drop:"dirt"},
  dirt:{label:"Dirt",solid:true,drop:"dirt"},
  stone:{label:"Stone",solid:true,drop:"stone"},
  wood:{label:"Wood",solid:true,drop:"wood"},
  leaves:{label:"Leaves",solid:true,drop:"leaves"},
  sand:{label:"Sand",solid:true,drop:"sand"},
  water:{label:"Water",solid:false,drop:null}
};
export const RECIPES = [
  {id:"planks",name:"Wood planks",cost:{wood:1},give:{planks:4}},
  {id:"sticks",name:"Sticks",cost:{planks:2},give:{sticks:4}},
  {id:"workbench",name:"Workbench",cost:{planks:4},give:{workbench:1}},
  {id:"stone_pick",name:"Stone tool",cost:{stone:3,sticks:2},give:{stone_tool:1}},
  {id:"campfire",name:"Campfire",cost:{wood:3,stone:2},give:{campfire:1}}
];
export class Inventory {
  constructor(){this.items={dirt:12,wood:0,stone:0,leaves:0,sand:0,planks:0,sticks:0,workbench:0,stone_tool:0,campfire:0};this.selected=0;this.slots=["dirt","wood","stone","planks","sticks","workbench","campfire","stone_tool"];}
  add(item,count=1){this.items[item]=(this.items[item]||0)+count;}
  has(cost){return Object.entries(cost).every(([k,v])=>(this.items[k]||0)>=v);}
  craft(recipe){if(!this.has(recipe.cost))return false;for(const [k,v] of Object.entries(recipe.cost))this.items[k]-=v;for(const [k,v] of Object.entries(recipe.give))this.add(k,v);return true;}
  take(item,count=1){if((this.items[item]||0)<count)return false;this.items[item]-=count;return true;}
  save(){return {items:this.items,selected:this.selected};}
  load(data){if(!data)return;this.items={...this.items,...data.items};this.selected=Math.max(0,Math.min(this.slots.length-1,Number(data.selected)||0));}
}
export class DropField {
  constructor(){this.drops=[];}
  spawn(item,x,y,z,count=1){this.drops.push({item,x,y,z,count,age:0});}
  update(dt,player,inventory){for(let i=this.drops.length-1;i>=0;i--){const d=this.drops[i];d.age+=dt;d.y+=Math.sin(d.age*4)*.002;const dist=Math.hypot(player.x-d.x,player.y-d.y,player.z-d.z);if(dist<1.5){inventory.add(d.item,d.count);this.drops.splice(i,1);}else if(d.age>180)this.drops.splice(i,1);}}
  save(){return this.drops;}
  load(d){this.drops=Array.isArray(d)?d:[];}
}