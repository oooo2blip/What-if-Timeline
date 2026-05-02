const { v4: uuidv4 } = require('uuid');

let nodes = [];
let branches = [];
let tags = [];
let nodeTags = [];
let branchTags = [];

function getTimestamp() {
  return new Date().toISOString();
}

function initSampleData() {
  const sampleTags = [
    { id: uuidv4(), name: '重要', color: '#EF4444' },
    { id: uuidv4(), name: '工作', color: '#3B82F6' },
    { id: uuidv4(), name: '个人', color: '#10B981' },
    { id: uuidv4(), name: '决策', color: '#F59E0B' }
  ];
  tags = sampleTags;

  const node1 = {
    id: uuidv4(),
    title: '大学专业选择',
    content: '2016年高考结束，面临选择大学专业的关键决策。当时在计算机科学和金融专业之间犹豫不定。',
    date: '2016-06-10',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  const node2 = {
    id: uuidv4(),
    title: '第一份工作',
    content: '2020年大学毕业，收到了多家公司的offer。在创业公司和大型互联网公司之间做出选择。',
    date: '2020-07-01',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  nodes = [node1, node2];

  nodeTags = [
    { node_id: node1.id, tag_id: sampleTags[2].id },
    { node_id: node1.id, tag_id: sampleTags[3].id },
    { node_id: node2.id, tag_id: sampleTags[1].id },
    { node_id: node2.id, tag_id: sampleTags[3].id }
  ];

  const branch1_1 = {
    id: uuidv4(),
    node_id: node1.id,
    parent_branch_id: null,
    title: '如果当时选择金融专业',
    content: '如果当初选择了金融专业，现在可能在投行或券商工作。工作压力大但薪资可能更高，社交圈也会完全不同。可能需要经常加班，出差频繁。',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  const branch1_2 = {
    id: uuidv4(),
    node_id: node1.id,
    parent_branch_id: null,
    title: '如果当时选择医学专业',
    content: '如果当初听从父母建议选择医学，现在可能还在规培阶段。虽然稳定但学习周期很长，需要极大的耐心和责任心。',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  const branch1_1_1 = {
    id: uuidv4(),
    node_id: node1.id,
    parent_branch_id: branch1_1.id,
    title: '如果在金融领域选择量化方向',
    content: '如果在金融领域选择量化分析方向，可能需要更多的编程和数学能力。工作内容会更接近数据科学，可以使用Python、R等工具进行策略开发。',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  const branch2_1 = {
    id: uuidv4(),
    node_id: node2.id,
    parent_branch_id: null,
    title: '如果选择了创业公司',
    content: '如果当初选择了创业公司，可能会经历更快的成长，但也面临更大的风险。可能需要承担更多角色，接触产品、运营等多个领域。',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  branches = [branch1_1, branch1_2, branch1_1_1, branch2_1];

  branchTags = [
    { branch_id: branch1_1.id, tag_id: sampleTags[3].id },
    { branch_id: branch1_2.id, tag_id: sampleTags[3].id },
    { branch_id: branch1_1_1.id, tag_id: sampleTags[1].id },
    { branch_id: branch2_1.id, tag_id: sampleTags[3].id }
  ];
}

initSampleData();

function getTagsForEntity(entityId, tagTable, entityIdColumn) {
  const tagLinks = tagTable.filter(link => link[entityIdColumn] === entityId);
  return tagLinks.map(link => tags.find(t => t.id === link.tag_id)).filter(Boolean);
}

function getBranchesWithTags(nodeId, parentBranchId = null) {
  const matchedBranches = branches.filter(b => b.node_id === nodeId && b.parent_branch_id === parentBranchId);
  
  for (const branch of matchedBranches) {
    branch.tags = getTagsForEntity(branch.id, branchTags, 'branch_id');
    branch.children = getBranchesWithTags(nodeId, branch.id);
  }

  return matchedBranches;
}

const db = {
  prepare: function(query) {
    const self = this;
    return {
      all: function(...params) {
        return self.executeQuery(query, params, 'all');
      },
      get: function(...params) {
        return self.executeQuery(query, params, 'get');
      },
      run: function(...params) {
        return self.executeQuery(query, params, 'run');
      }
    };
  },

  executeQuery: function(query, params, mode) {
    query = query.trim();
    
    if (query.toUpperCase().startsWith('SELECT')) {
      return this.handleSelect(query, params, mode);
    } else if (query.toUpperCase().startsWith('INSERT')) {
      return this.handleInsert(query, params);
    } else if (query.toUpperCase().startsWith('UPDATE')) {
      return this.handleUpdate(query, params);
    } else if (query.toUpperCase().startsWith('DELETE')) {
      return this.handleDelete(query, params);
    }
    
    return [];
  },

  handleSelect: function(query, params, mode) {
    if (query.includes('nodes ORDER BY date')) {
      return [...nodes].sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    if (query.includes('FROM nodes WHERE id = ?')) {
      return nodes.find(n => n.id === params[0]);
    }
    
    if (query.includes('FROM tags')) {
      return tags;
    }
    
    if (query.includes('FROM tags WHERE name = ?')) {
      return tags.find(t => t.name === params[0]);
    }
    
    if (query.includes('FROM branches WHERE id = ?')) {
      return branches.find(b => b.id === params[0]);
    }
    
    if (query.includes('LIKE ? OR content LIKE ?')) {
      const pattern = params[0];
      const keyword = pattern.replace(/%/g, '').toLowerCase();
      
      if (query.includes('FROM nodes')) {
        return nodes.filter(n => 
          n.title.toLowerCase().includes(keyword) || 
          (n.content && n.content.toLowerCase().includes(keyword))
        );
      } else {
        return branches.filter(b => 
          b.title.toLowerCase().includes(keyword) || 
          (b.content && b.content.toLowerCase().includes(keyword))
        );
      }
    }
    
    if (query.includes('JOIN node_tags')) {
      const tagName = params[0];
      const tag = tags.find(t => t.name === tagName);
      if (!tag) return [];
      const linkedNodeIds = nodeTags.filter(nt => nt.tag_id === tag.id).map(nt => nt.node_id);
      return nodes.filter(n => linkedNodeIds.includes(n.id));
    }
    
    if (query.includes('JOIN branch_tags')) {
      const tagName = params[0];
      const tag = tags.find(t => t.name === tagName);
      if (!tag) return [];
      const linkedBranchIds = branchTags.filter(bt => bt.tag_id === tag.id).map(bt => bt.branch_id);
      return branches.filter(b => linkedBranchIds.includes(b.id));
    }
    
    return [];
  },

  handleInsert: function(query, params) {
    if (query.includes('INTO nodes')) {
      const newNode = {
        id: params[0],
        title: params[1],
        content: params[2],
        date: params[3],
        created_at: params[4],
        updated_at: params[5]
      };
      nodes.push(newNode);
      return { changes: 1, lastInsertRowid: newNode.id };
    }
    
    if (query.includes('INTO tags')) {
      const newTag = {
        id: params[0],
        name: params[1],
        color: '#3B82F6'
      };
      tags.push(newTag);
      return { changes: 1, lastInsertRowid: newTag.id };
    }
    
    if (query.includes('INTO node_tags')) {
      nodeTags.push({
        node_id: params[0],
        tag_id: params[1]
      });
      return { changes: 1 };
    }
    
    if (query.includes('INTO branches')) {
      const newBranch = {
        id: params[0],
        node_id: params[1],
        parent_branch_id: params[2],
        title: params[3],
        content: params[4],
        created_at: params[5],
        updated_at: params[6]
      };
      branches.push(newBranch);
      return { changes: 1, lastInsertRowid: newBranch.id };
    }
    
    if (query.includes('INTO branch_tags')) {
      branchTags.push({
        branch_id: params[0],
        tag_id: params[1]
      });
      return { changes: 1 };
    }
    
    return { changes: 0 };
  },

  handleUpdate: function(query, params) {
    if (query.includes('UPDATE nodes')) {
      const nodeId = params[params.length - 1];
      const node = nodes.find(n => n.id === nodeId);
      if (!node) return { changes: 0 };
      
      let paramIndex = 0;
      if (query.includes('title = ?')) {
        node.title = params[paramIndex++];
      }
      if (query.includes('content = ?')) {
        node.content = params[paramIndex++];
      }
      if (query.includes('date = ?')) {
        node.date = params[paramIndex++];
      }
      node.updated_at = getTimestamp();
      
      return { changes: 1 };
    }
    
    if (query.includes('UPDATE branches')) {
      const branchId = params[params.length - 1];
      const branch = branches.find(b => b.id === branchId);
      if (!branch) return { changes: 0 };
      
      let paramIndex = 0;
      if (query.includes('title = ?')) {
        branch.title = params[paramIndex++];
      }
      if (query.includes('content = ?')) {
        branch.content = params[paramIndex++];
      }
      branch.updated_at = getTimestamp();
      
      return { changes: 1 };
    }
    
    return { changes: 0 };
  },

  handleDelete: function(query, params) {
    if (query.includes('FROM nodes WHERE id = ?')) {
      const nodeId = params[0];
      const index = nodes.findIndex(n => n.id === nodeId);
      if (index > -1) {
        nodes.splice(index, 1);
        return { changes: 1 };
      }
      return { changes: 0 };
    }
    
    if (query.includes('FROM node_tags WHERE node_id = ?')) {
      const nodeId = params[0];
      const before = nodeTags.length;
      nodeTags = nodeTags.filter(nt => nt.node_id !== nodeId);
      return { changes: before - nodeTags.length };
    }
    
    if (query.includes('FROM branches WHERE node_id = ?')) {
      const nodeId = params[0];
      const before = branches.length;
      branches = branches.filter(b => b.node_id !== nodeId);
      return { changes: before - branches.length };
    }
    
    if (query.includes('FROM branches WHERE id = ?')) {
      const branchId = params[0];
      
      function deleteBranchTree(id) {
        const children = branches.filter(b => b.parent_branch_id === id);
        for (const child of children) {
          deleteBranchTree(child.id);
        }
        branchTags = branchTags.filter(bt => bt.branch_id !== id);
        const index = branches.findIndex(b => b.id === id);
        if (index > -1) {
          branches.splice(index, 1);
        }
      }
      
      deleteBranchTree(branchId);
      return { changes: 1 };
    }
    
    if (query.includes('FROM branch_tags WHERE branch_id = ?')) {
      const branchId = params[0];
      const before = branchTags.length;
      branchTags = branchTags.filter(bt => bt.branch_id !== branchId);
      return { changes: before - branchTags.length };
    }
    
    if (query.includes('branch_id IN')) {
      const nodeId = params[0];
      const branchIds = branches.filter(b => b.node_id === nodeId).map(b => b.id);
      const before = branchTags.length;
      branchTags = branchTags.filter(bt => !branchIds.includes(bt.branch_id));
      return { changes: before - branchTags.length };
    }
    
    return { changes: 0 };
  },

  getTagsForEntity,
  getBranchesWithTags
};

module.exports = db;
